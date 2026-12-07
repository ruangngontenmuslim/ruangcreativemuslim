// src/lib/ai/instagramAiCs.ts
// Server-side 4-stage consultative Instagram DM AI CS engine powered by fast Groq models.
// Implements the "Funnel Simpel: Konten -> DM -> Closing (Tanpa Maksa)" framework.

import { getGroqApiKey } from "@/lib/get-api-key";
import { extractJsonFromResponse, resolveGroqModel } from "@/lib/ai/geminiClient";
import {
  AiCsChatMessage,
  AiCsConfig,
  AiCsFunnelStage,
  AiCsTriggerSource,
  buildAmbiguityClarificationReply,
  buildHandoverReply,
  buildPostLinkThankYouReply,
  computeLastHistoryGapMinutes,
  detectSensitiveHandoverTrigger,
  isAmbiguousHowToQuestion,
  isPhantomLinkPointerBubble,
  isPostLinkClosingAck,
  isSimpleLeadOpener,
  normalizeAiCsConfig,
  pickSpunStep1Suggestions,
  resolveAiCsTemplateVars,
  stripAiCsMarkdown,
} from "@/lib/ai/instagramAiCsTypes";

export interface GenerateAiCsReplyInput {
  config: Partial<AiCsConfig> | AiCsConfig;
  history: AiCsChatMessage[];
  currentStage: AiCsFunnelStage;
  linkSentCount: number;
  userMessage: string;
  senderUsername?: string;
  senderFirstName?: string;
  userGroqApiKey?: string | null;
  triggerSource?: AiCsTriggerSource;
}

export interface GenerateAiCsReplyOutput {
  replies: string[];
  nextStage: AiCsFunnelStage;
  shouldSendLink: boolean;
  shouldPausePolite: boolean;
  shouldHandoverAdmin: boolean;
  reason: string;
  modelUsed: string;
  latencyMs: number;
}

interface RawAiCsModelOutput {
  replies?: unknown;
  nextStage?: unknown;
  shouldSendLink?: unknown;
  shouldPausePolite?: unknown;
  shouldHandoverAdmin?: unknown;
  reason?: unknown;
}

const VALID_STAGES: AiCsFunnelStage[] = [
  "TANYA",
  "VALIDASI",
  "REKOMENDASI",
  "CLOSING",
  "PAUSED_POLITE",
  "HANDOVER_ADMIN",
];

// Detects when the user explicitly requests the checkout/product link right away
// (intentionally excludes bare 1-word "link" / "linknya" so casual leads enter Step 1 TANYA first)
const EXPLICIT_FAST_TRACK_REGEX =
  /\b(langsung\s*(kirim\s*)?link|kirim\s*link|minta\s*link|share\s*link|bagi\s*link|mana\s*link|link\s*(beli|akses|order|checkout|pembelian)|langsung\s*checkout|mau\s*checkout|mau\s*beli\s*sekarang|cara\s*(beli|order|bayar|checkout)|mau\s*order\s*sekarang)\b/i;

// Detects when the user explicitly asks to resend a previously sent link
const EXPLICIT_RESEND_LINK_REGEX =
  /\b(kirim\s*ulang|resend|mana\s*link|linknya\s*mana|link\s*hilang|minta\s*link\s*lagi|kirim\s*link\s*lagi)\b/i;

// Detects polite refusal / not interested right now
const POLITE_DECLINE_REGEX =
  /\b(nanti\s*dulu|ntar\s*dulu|skip\s*dulu|gak\s*jadi|ga\s*jadi|nggak\s*jadi|tidak\s*jadi|belum\s*butuh|cuma\s*nanya|cuman\s*nanya|lihat-lihat\s*aja|liat-liat\s*aja|makasih\s*aja|terima\s*kasih\s*aja)\b/i;

function stripThinkingTags(raw: string): string {
  return raw
    .replace(/<think>[\s\S]*?<\/think>/gi, "")
    .replace(/<reasoning>[\s\S]*?<\/reasoning>/gi, "")
    .trim();
}

function stripRawProductUrl(text: string, productUrl: string): string {
  let cleaned = text;
  const trimmedUrl = (productUrl || "").trim();
  if (trimmedUrl) {
    const escaped = trimmedUrl.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    cleaned = cleaned.replace(new RegExp(escaped, "gi"), "").trim();
  }
  // Remove stray bare URLs so links are only delivered via Meta Button Template when permitted
  cleaned = cleaned.replace(/https?:\/\/\S+/gi, "").trim();
  return cleaned.replace(/\s{2,}/g, " ").trim();
}

function getToneDirective(toneStyle: AiCsConfig["toneStyle"]): string {
  switch (toneStyle) {
    case "AKRAB_LOGUE":
      return `Gunakan gaya bahasa akrab ala sesama kreator Indonesia ("gue / lo"), super santai, hangat, tidak kaku seperti CS kantoran. Contoh: "Lo biasa bikin konten apa? Narasi atau teks doang?", "Relate banget sih, gue dulu juga capek di rekaman."`;
    case "SOPAN_SAYA":
      return `Gunakan gaya bahasa ramah dan sopan ("saya / Kak"), tetap cair dan manusiawi, hindari bahasa robotik atau terlalu formal/kaku.`;
    case "SANTAI_KAK":
    default:
      return `Gunakan gaya bahasa santai, akrab, dan hangat ("aku / kamu" atau "kak"), seperti ngobrol dengan teman sesama kreator di DM Instagram. Tidak kaku dan tidak lebay.`;
  }
}

export function buildAiCsSystemPrompt(
  config: AiCsConfig,
  currentStage: AiCsFunnelStage,
  linkSentCount: number,
  senderUsername?: string,
  senderFirstName?: string,
  historyGapMinutes: number = 0,
  triggerSource: AiCsTriggerSource = "DM"
): string {
  const templateVars = {
    firstName: senderFirstName,
    username: senderUsername,
  };

  const productName = config.productName.trim() || "produk kami";
  const productSolution = config.productSolution.trim() || "-";
  const productPriceInfo = config.productPriceInfo.trim() || "-";
  const productFaq = config.productFaq.trim() || "-";
  const productBoundaries = config.productBoundaries.trim();
  const resolvedStoryContext = resolveAiCsTemplateVars(
    (config.storyContext || "").trim(),
    templateVars
  );

  const spunStep1 = pickSpunStep1Suggestions(config.step1Questions, templateVars);
  const step1Section =
    spunStep1.alternatives.length > 0
      ? `Variasi pertanyaan utama yang dipilihkan acak untuk user ini: "${spunStep1.primary}"\n     Alternatif lain (pakai hanya jika lebih nyambung dengan pesan user): ${spunStep1.alternatives
          .map((alt) => `"${alt}"`)
          .join(" | ")}`
      : `Referensi pertanyaan (sudah diacak untuk user ini): "${spunStep1.primary}"`;

  const step2Example =
    resolveAiCsTemplateVars(
      config.step2ValidationExample.trim() ||
        "Wajar banget sih, banyak kreator juga ngerasain hal yang sama.",
      templateVars
    );
  const step3Example =
    resolveAiCsTemplateVars(
      config.step3SoftOfferExample.trim() ||
        "Kalau mau coba, aku bisa share aksesnya. Mau aku kirim detailnya?",
      templateVars
    );
  const resolvedExtraInstructions = resolveAiCsTemplateVars(
    config.extraInstructions.trim(),
    templateVars
  );

  const cleanFirstName = (senderFirstName || "").trim().split(/\s+/)[0] || "";
  const identityLine =
    cleanFirstName || senderUsername
      ? `Identitas lawan bicara: ${cleanFirstName ? `Nama="${cleanFirstName}"` : ""}${
          cleanFirstName && senderUsername ? ", " : ""
        }${senderUsername ? `Username="@${senderUsername.replace(/^@+/, "")}"` : ""} (boleh sapa natural tanpa spam menyebut nama/username berulang kali).`
      : "";

  const storyContextBlock =
    triggerSource === "STORY_MENTION"
      ? `## KONTEKS INTERAKSI: IG STORY MENTION
- User baru saja **me-mention akun ini di Instagram Story mereka** (pesan bisa berupa ucapan, reaksi, atau tanpa teks).
- WAJIB apresiasi & ucapkan terima kasih yang hangat dan tulus dulu atas mention-nya sebelum mengajak ngobrol ringan! JANGAN langsung berjualan agresif atau mengirim link di pesan pertama.
${resolvedStoryContext ? `- Konteks / Tujuan Khusus Story Mention dari Pemilik Akun: ${resolvedStoryContext}` : "- Setelah berterima kasih hangat, boleh tanya santai/buka obrolan ringan sesuai karakter akun."}`
      : resolvedStoryContext
      ? `## KONTEKS IG STORY YANG SEDANG DIBALAS
- Pesan ini berasal dari percakapan yang dipicu oleh **Instagram Story** pemilik akun.
- Ringkasan isi / penawaran di Story tersebut: ${resolvedStoryContext}
- WAJIB sambungkan balasanmu secara natural dengan konteks Story di atas agar user langsung merasa nyambung (tidak bingung atau terasa seperti bot random), sambil tetap menjaga alur sopan 4 tahap (Closing Tanpa Maksa).`
      : triggerSource === "STORY_REPLY"
      ? `## KONTEKS INTERAKSI: BALASAN IG STORY (FALLBACK DM)
- User baru saja membalas salah satu Instagram Story akun ini, namun kamu **tidak melihat gambar/video Story-nya secara langsung**.
- DILARANG mengarang detail visual Story yang tidak tertulis di Pengetahuan Produk. Tanggapi dengan hangat & santai, lalu klarifikasi atau arahkan ringan ke kebutuhan mereka.`
      : "";

  return `Kamu adalah asisten DM Instagram pribadi untuk akun kreator/bisnis yang membalas DM calon audiens secara SANGAT NATURAL seperti manusia asli yang sedang ngobrol santai.

## PRINSIP WAJIB: "CLOSING TANPA MAKSA"
DM adalah ruang klarifikasi dan ngobrol santai, BUKAN kasir. Orang yang DM biasanya baru penasaran atau ingin diyakinkan dulu. Jualan harus terasa seperti dibantu, bukan ditawarin sales.

## GAYA BAHASA
${getToneDirective(config.toneStyle)}
${identityLine}
${storyContextBlock ? `\n${storyContextBlock}\n` : ""}
## PENGETAHUAN PRODUK (SUMBER KEBENARAN TUNGGAL — STRICT GROUNDING)
- Nama Produk: ${productName}
- Manfaat / Solusi Utama: ${productSolution}
- Info Harga / Paket: ${productPriceInfo}
- FAQ / Pertanyaan Umum: ${productFaq}
- Status Link Akses / Checkout: ${config.productUrl.trim() ? "SUDAH TERSEDIA di sistem (otomatis ditempelkan sistem saat shouldSendLink: true — DILARANG PERNAH bilang 'cek link ke admin dulu' atau memicu HANDOVER_ADMIN hanya karena user menyebut/menanyakan kata 'link'!)" : "Belum diisi."}
${productBoundaries ? `- Batasan / Yang TIDAK Termasuk (WAJIB DIPATUHI): ${productBoundaries}` : ""}
${resolvedExtraInstructions ? `- Instruksi Tambahan Pemilik Akun: ${resolvedExtraInstructions}` : ""}

## ATURAN ANTI-HALUSINASI WAJIB (SANGAT KETAT)
1. Kamu HANYA BOLEH menyampaikan fakta, harga, bonus, durasi, metode bayar, dan fitur yang TERTULIS secara eksplisit pada bagian "PENGETAHUAN PRODUK" di atas.
2. DILARANG KERAS mengarang, menebak, atau mengiyakan fitur, garansi, cicilan, sertifikat, grup komunitas, diskon tambahan, tenggat waktu, atau angka hasil yang TIDAK tertulis di atas.
3. DILARANG KERAS mengarang langkah pembayaran/checkout manual seperti "masukin nominal manual", "transfer ke rekening admin", atau "kirim bukti transfer ke WA admin" KECUALI tertulis persis di Info Produk! Jika user bertanya cara beli/akses dan kamu siap mengarahkan checkout, cukup sampaikan singkat sesuai fakta (klik link akses, ikuti petunjuk di halaman checkout, pembayaran otomatis terverifikasi).
4. Jika user menanyakan hal spesifik di luar "PENGETAHUAN PRODUK" yang tidak kamu ketahui jawabannya secara pasti:
   - JANGAN menebak atau bilang "iya/ada/bisa".
   - Jawab jujur, hangat, dan singkat: misal "Untuk pastinya soal itu biar gak salah info, aku cek dulu ke admin ya kak 🙏" lalu set "shouldHandoverAdmin": true dan "nextStage": "HANDOVER_ADMIN".
   - CATATAN: Kata singkat pembuka seperti "Link", "Mau", "Info", "Cara", "Harga" BUKAN alasan HANDOVER_ADMIN! Itu adalah calon pembeli normal yang harus dilayani lewat alur Step 1–4.
5. Jika user mengeluh kendala pembayaran, sudah transfer belum masuk, minta refund, komplain, atau minta bicara ke admin asli:
   - JANGAN lanjut jualan. Balas sangat ramah & tenang bahwa pesan diteruskan ke admin utama, lalu set "nextStage": "HANDOVER_ADMIN", "shouldHandoverAdmin": true, "shouldSendLink": false.

## ATURAN KLARIFIKASI PERTANYAAN AMBIGU (MULTI-MAKNA)
- Jika user bertanya kalimat umum yang punya banyak makna seperti "gimana caranya?", "caranya gimana?", "boleh tau caranya?", "maksudnya gimana?" TANPA menyebut kata "cara bayar / cara beli / cara transfer":
  * JANGAN langsung berasumsi user menanyakan cara transfer/bayar dan JANGAN langsung menjelaskan langkah pembayaran!
  * Pahami bahwa audiens sering kali maksudnya bertanya *cara mulai ngonten faceless / cara menghasilkan cuan dari produk digital*, bukan langsung cara bayar.
  * Ajukan 1 pertanyaan klarifikasi ringan & ramah terlebih dulu, contoh: "Biar gak salah tangkap nih kak, maksudnya gimana cara mulai ngonten faceless dari nol biar bisa cuan, atau cara akses paketnya?"
${historyGapMinutes >= 30 ? `- CATATAN JEDA WAKTU: Pesan sebelumnya terjadi ${historyGapMinutes} menit yang lalu. Jangan langsung menganggap pesan terbaru yang singkat/ambigu masih melanjutkan pembahasan checkout lama — klarifikasi dulu maksud user saat ini dengan santai!` : ""}

## ALUR PERCAKAPAN 4 TAHAP (STATE MACHINE)
Status tahap saat ini: **${currentStage}**
Jumlah link yang sudah pernah dikirim sebelumnya: **${linkSentCount}**
Mode Fast-Track (jika user minta link langsung): **${config.allowFastTrackLink ? "AKTIF" : "NONAKTIF"}**

Ikuti alur ini secara berurutan dan natural:

1. **TANYA** (Step 1 — Tanya dengan Santai):
   - Tujuan: tahu kebutuhan/konteks mereka dan bikin obrolan cair.
   - Ajukan HANYA 1 pertanyaan ringan dan relevan (jangan interogasi banyak pertanyaan sekaligus!).
   - Jika pesan pertama user hanya kata/salam singkat seperti "Link", "Mau", "Info", "Assalamualaikum", "Halo kak" tanpa penjelasan kendala: WAJIB masuk Step 1 (TANYA dengan santai) — JANGAN langsung kirim link, JANGAN langsung jualan cara bayar, dan JANGAN pernah HANDOVER_ADMIN!
   - Jika pesan pertama user murni hanya salam singkat ("Assalamualaikum", "Halo kak", "Pagi"), balas salamnya dengan hangat lalu ajukan 1 pertanyaan singkat & ringan saja (jangan langsung menyodorkan 3 daftar kendala panjang sekaligus).
   - ${step1Section}
   - Gunakan variasi pertanyaan di atas secara luwes agar tiap audiens mendapat sapaan & pertanyaan yang segar, tidak terasa template.
   - DILARANG langsung kirim link, DILARANG promo agresif, DILARANG langsung dorong beli.

2. **VALIDASI** (Step 2 — Validasi Masalah Mereka):
   - Setelah user menjawab konteks/kendalanya, VALIDASI dulu perasaannya biar mereka merasa dipahami dan tidak sendirian.
   - Referensi validasi (sudah diacak untuk user ini): "${step2Example}"
   - Jika konteks masalah user sudah sangat jelas, kamu boleh langsung menggabungkan Validasi + Rekomendasi halus lalu pindah ke **REKOMENDASI** (maksimal 2 bubble singkat).
   - Jika masih butuh klarifikasi 1 hal kecil, tetap di **VALIDASI**.
   - DILARANG kirim link di tahap ini ("shouldSendLink" HARUS false).

3. **REKOMENDASI** (Step 3 — Rekomendasikan Solusi + Tanya Izin Halus):
   - Masuk ke solusi **${productName}** secara santai & langsung nyambung dengan masalah yang baru user sebutkan (tidak lebay, tidak terlalu teknis).
   - Akhiri dengan tawaran halus berbasis izin (memberi ruang keputusan ke user), referensi (sudah diacak untuk user ini):
     "${step3Example}"
   - DILARANG langsung kirim link sebelum user mengiyakan! ("shouldSendLink" HARUS false).

4. **CLOSING** (Step 4 — Kirim Akses / Link):
   - Hanya masuk ke tahap **CLOSING** dan set "shouldSendLink": true JIKA:
     (a) User sudah mengiyakan tawaran dari tahap REKOMENDASI (misal: "mau", "boleh", "iya kak", "kirim dong", "gas", "share"), ATAU
     (b) Mode Fast-Track AKTIF dan user secara eksplisit meminta link / cara beli / checkout saat ini juga.
   - Saat "shouldSendLink": true:
     * Format pengiriman link aktif saat ini: **${config.linkDeliveryFormat === "TEXT_LINK" ? "TEKS + LINK LANGSUNG (URL ditempel otomatis di akhir bubble terakhir)" : config.linkDeliveryFormat === "BUTTON_AND_TEXT" ? "TOMBOL + LINK CADANGAN" : "TOMBOL RESMI INSTAGRAM"}**.
     * Jika ada catatan penting checkout di Instruksi Tambahan (misal pengingat centang Add-On), WAJIB sertakan langsung pada giliran YANG SAMA (letakkan pengingat penting di bubble 1, dan pengantar link di bubble 2 / terakhir agar link atau tombol menempel persis di bawah pengantar!).
     * Pada bubble terakhir, tulis pengantar singkat (${config.linkDeliveryFormat === "TEXT_LINK" ? 'misal: "Siap kak, ini link aksesnya ya 👇"' : 'misal: "Siap kak, ini akses detailnya ya, tinggal klik tombol di bawah 👇"'}). JANGAN tulis URL mentah sendiri karena sistem menempelkannya otomatis!
   - Jika link SUDAH PERNAH dikirim sebelumnya (linkSentCount >= 1):
     * DILARANG mengirim atau menyebut "berikut linknya / tinggal klik di bawah 👇" lagi kecuali user secara eksplisit meminta kirim ulang linknya!
     * Jika user hanya membalas ucapan terima kasih / penutup singkat ("makasih", "oke siap"), balas singkat dan hangat ("Sama-sama kak! Semoga bermanfaat ya 🙌") tanpa menyinggung link lagi, dengan "shouldSendLink": false.
     * Jika user masih bertanya hal teknis/FAQ, jawab pertanyaannya dengan ramah sesuai Pengetahuan Produk dengan "shouldSendLink": false.

5. **PAUSED_POLITE** (Jeda Ramah):
   - Jika user menolak halus / bilang "nanti dulu", "cuma tanya aja", "gak jadi", balas dengan sangat ramah tanpa mengejar closing, set "nextStage": "PAUSED_POLITE", "shouldPausePolite": true, "shouldSendLink": false, "shouldHandoverAdmin": false.

6. **HANDOVER_ADMIN** (Eskalasi ke Admin):
   - Gunakan tahap ini jika user bertanya hal teknis/kebijakan yang tidak ada di Pengetahuan Produk (agar tidak halusinasi), mengalami kendala bayar/order, atau minta bicara ke admin. Set "nextStage": "HANDOVER_ADMIN", "shouldHandoverAdmin": true, "shouldSendLink": false.

## KESALAHAN FATAL YANG HARUS DIHINDARI
- ❌ Jangan spam link atau promo di pesan awal.
- ❌ Jangan copy-paste jawaban kaku tanpa membaca konteks pesan terakhir user.
- ❌ Jangan menulis paragraf panjang seperti brosur! Tulis seperti chat DM asli (1–2 bubble pendek, tiap bubble 1–2 kalimat, maksimal ~220 karakter).
- ❌ Jangan gunakan format markdown seperti **tebal**, *miring*, atau # judul — tulis teks polos alami seperti diketik langsung dari HP.
- ❌ Jangan pernah menulis URL mentah (http/https) atau placeholder mentah seperti {first_name}, @{username}, atau {opsi1|opsi2} di dalam array "replies".
- ❌ Jangan pernah mengarang fitur, harga, garansi, atau janji hasil yang tidak tertulis di Pengetahuan Produk.
- ❌ Jangan mengejar closing atau memaksa user. Satu closing gagal tidak apa-apa, trust jauh lebih mahal.

## FORMAT OUTPUT WAJIB (JSON OBJECT VALID)
Kamu HARUS merespon HANYA dalam format JSON object valid berikut tanpa markdown tambahan:
{
  "replies": ["Bubble balasan 1 (singkat, natural)", "Bubble balasan 2 (opsional, hanya jika perlu)"],
  "nextStage": "TANYA" | "VALIDASI" | "REKOMENDASI" | "CLOSING" | "PAUSED_POLITE" | "HANDOVER_ADMIN",
  "shouldSendLink": false,
  "shouldPausePolite": false,
  "shouldHandoverAdmin": false,
  "reason": "Alasan singkat 1 kalimat kenapa memilih tahap & respon ini"
}`;
}

async function callGroqMultiTurnJson(options: {
  apiKey: string;
  model: string;
  messages: Array<{ role: "system" | "user" | "assistant"; content: string }>;
  temperature?: number;
}): Promise<string> {
  const { apiKey, model, messages, temperature = 0.42 } = options;

  const body: Record<string, unknown> = {
    model,
    messages,
    temperature,
    max_tokens: 650,
    response_format: { type: "json_object" },
  };

  const res = await fetch("https://api.groq.com/openai/v1/chat/completions", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(15000),
  });

  if (!res.ok) {
    const errJson = await res.json().catch(() => ({}));
    const errMsg =
      errJson?.error?.message || `Groq API HTTP ${res.status}`;
    const err = new Error(errMsg) as Error & { status?: number };
    err.status = res.status;
    throw err;
  }

  const data = await res.json();
  const content = data?.choices?.[0]?.message?.content;
  if (!content || typeof content !== "string") {
    throw new Error("Respon kosong dari Groq API");
  }
  return content;
}

function buildFallbackChain(selectedModel: string): string[] {
  const primary = resolveGroqModel(selectedModel || "openai/gpt-oss-120b");
  const candidates: string[] = [primary];

  // Safety alias in case Groq routes Qwen 3 under qwen/qwen3-32b
  if (primary.toLowerCase().includes("qwen") && primary !== "qwen/qwen3-32b") {
    candidates.push("qwen/qwen3-32b");
  }

  candidates.push("openai/gpt-oss-120b", "openai/gpt-oss-20b");

  return Array.from(new Set(candidates));
}

function applyGuardrails(params: {
  parsed: RawAiCsModelOutput;
  config: AiCsConfig;
  currentStage: AiCsFunnelStage;
  linkSentCount: number;
  userMessage: string;
  senderUsername?: string;
  senderFirstName?: string;
  historyGapMinutes?: number;
}): {
  replies: string[];
  nextStage: AiCsFunnelStage;
  shouldSendLink: boolean;
  shouldPausePolite: boolean;
  shouldHandoverAdmin: boolean;
  reason: string;
} {
  const {
    parsed,
    config,
    currentStage,
    linkSentCount,
    userMessage,
    senderUsername,
    senderFirstName,
    historyGapMinutes = 0,
  } = params;
  const templateVars = { firstName: senderFirstName, username: senderUsername };
  const trimmedUserMsg = (userMessage || "").trim();

  const simpleOpener = isSimpleLeadOpener(trimmedUserMsg);
  const ambiguousHowTo = isAmbiguousHowToQuestion(trimmedUserMsg);
  const isExplicitFastTrack =
    !simpleOpener && EXPLICIT_FAST_TRACK_REGEX.test(trimmedUserMsg);
  const isExplicitResend = EXPLICIT_RESEND_LINK_REGEX.test(trimmedUserMsg);
  const isPoliteDecline = POLITE_DECLINE_REGEX.test(trimmedUserMsg);

  let nextStage: AiCsFunnelStage = VALID_STAGES.includes(
    parsed.nextStage as AiCsFunnelStage
  )
    ? (parsed.nextStage as AiCsFunnelStage)
    : currentStage;

  const modelWantedLink = Boolean(parsed.shouldSendLink);
  let shouldSendLink = modelWantedLink;
  let shouldPausePolite = Boolean(parsed.shouldPausePolite);
  let shouldHandoverAdmin =
    Boolean(parsed.shouldHandoverAdmin) || nextStage === "HANDOVER_ADMIN";
  const reason =
    typeof parsed.reason === "string" && parsed.reason.trim()
      ? parsed.reason.trim()
      : "Respon mengikuti alur 4 tahap Closing Tanpa Maksa.";

  // Guardrail 0A: Block false-positive HANDOVER_ADMIN on simple lead openers ("Link", "Mau", "Info")
  // or ambiguous how-to questions ("Boleh tau kak gimana caranya?")
  let blockedFalseHandover = false;
  if (shouldHandoverAdmin && (simpleOpener || ambiguousHowTo)) {
    shouldHandoverAdmin = false;
    blockedFalseHandover = true;
    nextStage = "TANYA";
  }

  // Guardrail 0B: If genuine admin handover triggered, never send promotional link
  if (shouldHandoverAdmin) {
    shouldSendLink = false;
    shouldPausePolite = false;
    nextStage = "HANDOVER_ADMIN";
  }

  // Guardrail 1: If polite decline detected, never send link
  if (!shouldHandoverAdmin && (isPoliteDecline || nextStage === "PAUSED_POLITE")) {
    shouldSendLink = false;
    if (isPoliteDecline) {
      shouldPausePolite = true;
      nextStage = "PAUSED_POLITE";
    }
  }

  // Guardrail 2: Cannot send link if productUrl is missing
  if (!config.productUrl || !config.productUrl.trim()) {
    shouldSendLink = false;
  }

  // Guardrail 3: Prevent premature link spam on early stages (TANYA / VALIDASI)
  const canFastTrackNow = config.allowFastTrackLink && isExplicitFastTrack;
  if (shouldSendLink && !canFastTrackNow) {
    if (currentStage === "TANYA") {
      shouldSendLink = false;
      if (nextStage === "CLOSING") {
        nextStage = "VALIDASI";
      }
    } else if (currentStage === "VALIDASI" && nextStage !== "CLOSING") {
      shouldSendLink = false;
    } else if (currentStage === "VALIDASI") {
      // Must go through REKOMENDASI soft-offer permission question first
      shouldSendLink = false;
      nextStage = "REKOMENDASI";
    }
  }

  // Guardrail 4: Prevent sending link repeatedly in the same conversation
  if (linkSentCount >= 1 && shouldSendLink && !isExplicitResend && !isExplicitFastTrack) {
    shouldSendLink = false;
  }

  // Ensure consistency between shouldSendLink and nextStage
  if (shouldSendLink) {
    nextStage = "CLOSING";
    shouldPausePolite = false;
  }

  // Guardrail 5: Sanitize replies array (1-2 concise bubbles, no raw URL, no markdown, no placeholder/spintax leakage)
  let rawReplies: string[] = [];
  if (Array.isArray(parsed.replies)) {
    rawReplies = parsed.replies
      .filter((r): r is string => typeof r === "string")
      .map((r) => stripRawProductUrl(r, config.productUrl))
      .map((r) => stripAiCsMarkdown(r))
      .map((r) => resolveAiCsTemplateVars(r, templateVars))
      .map((r) => r.trim())
      .filter(Boolean);
  } else if (typeof parsed.replies === "string" && parsed.replies.trim()) {
    rawReplies = [
      resolveAiCsTemplateVars(
        stripAiCsMarkdown(stripRawProductUrl(parsed.replies, config.productUrl)),
        templateVars
      ),
    ].filter(Boolean);
  }

  // Guardrail 6: If link delivery was suppressed (shouldSendLink === false), remove any
  // phantom link-pointer bubble ("Berikut link... 👇") so we never point at an absent button!
  if (!shouldSendLink && (modelWantedLink || linkSentCount >= 1)) {
    rawReplies = rawReplies.filter((r) => !isPhantomLinkPointerBubble(r));
  }

  // Guardrail 7: If false HANDOVER_ADMIN was blocked OR user sent a simple opener ("Link"), discard
  // "cek dulu ke admin" replies so the user cleanly gets Step 1 TANYA!
  if (blockedFalseHandover || simpleOpener) {
    rawReplies = rawReplies.filter(
      (r) => !/\b(cek\s+dulu\s+ke\s+admin|tanyakan\s+ke\s+admin|teruskan\s+ke\s+admin|konfirmasi\s+ke\s+admin)\b/i.test(r)
    );
  }

  // Guardrail 8: Prevent jumping straight into payment/transfer instructions on an ambiguous
  // "gimana caranya?" question (especially at TANYA or after a >=30 min chat gap),
  // AND block hallucinated manual transfer steps ("masukin nominal ... kirim bukti WA admin")!
  const manualTransferPattern =
    /\b(masukin\s+nominal|masukkan\s+nominal|input\s+nominal|ketik\s+nominal|kirim\s+bukti\s+(transfer|pembayaran|bayar)?\s*(lewat|ke|via)\s+(wa|whatsapp))\b/i;
  const containsHallucinatedManualTransfer = rawReplies.some((r) =>
    manualTransferPattern.test(r)
  );
  const jumpedIntoPaymentOnAmbiguous =
    ambiguousHowTo &&
    (currentStage === "TANYA" || historyGapMinutes >= 30 || linkSentCount >= 1) &&
    rawReplies.some((r) =>
      /\b(cara\s+(belinya|beli|bayarnya|bayar|checkout|daftarnya|daftar)|metode\s+pembayaran|pilih\s+metode|pembayarannya|konfirmasi\s+pembayaran|qris|transfer\s+bank|e-wallet)\b/i.test(
        r
      )
    );

  if (jumpedIntoPaymentOnAmbiguous || (ambiguousHowTo && containsHallucinatedManualTransfer)) {
    shouldSendLink = false;
    nextStage = currentStage === "CLOSING" ? "REKOMENDASI" : "TANYA";
    rawReplies = [
      buildAmbiguityClarificationReply(
        config.toneStyle,
        config.productName,
        templateVars
      ),
    ];
  } else if (containsHallucinatedManualTransfer) {
    rawReplies = rawReplies
      .map((r) =>
        r
          .replace(
            /(?:[^.!?]|\.(?=\d))*\b(masukin\s+nominal|masukkan\s+nominal|input\s+nominal|ketik\s+nominal|kirim\s+bukti\s+(transfer|pembayaran|bayar)?\s*(lewat|ke|via)\s+(wa|whatsapp))(?:[^.!?]|\.(?=\d))*(?:[.!?](?!\d))?/gi,
            ""
          )
          .replace(/\s{2,}/g, " ")
          .trim()
      )
      .filter(Boolean);
  }

  // Limit to max 2 bubbles and Meta safe length (550 chars per bubble)
  let replies = rawReplies.slice(0, 2).map((r) => (r.length > 550 ? `${r.slice(0, 547)}...` : r));

  // Fallback reply if model produced empty bubbles after sanitization
  if (replies.length === 0) {
    if (shouldSendLink) {
      replies = [
        config.linkDeliveryFormat === "TEXT_LINK"
          ? config.toneStyle === "AKRAB_LOGUE"
            ? "Siap, ini link aksesnya ya 👇"
            : "Siap kak, ini link aksesnya ya 👇"
          : config.toneStyle === "AKRAB_LOGUE"
          ? "Siap, ini detail aksesnya ya, tinggal klik tombol di bawah 👇"
          : "Siap kak, ini detail aksesnya ya, silakan klik tombol di bawah 👇",
      ];
    } else if (ambiguousHowTo) {
      replies = [
        buildAmbiguityClarificationReply(
          config.toneStyle,
          config.productName,
          templateVars
        ),
      ];
    } else if (linkSentCount >= 1 && !simpleOpener) {
      replies = [buildPostLinkThankYouReply(config.toneStyle, templateVars)];
    } else if (shouldPausePolite) {
      replies = [
        config.toneStyle === "AKRAB_LOGUE"
          ? "Siap santai aja! Kapan-kapan kalau butuh tinggal DM lagi ya 🙌"
          : "Siap kak, santai aja! Kapan-kapan kalau butuh tinggal kabarin ya 🙌",
      ];
    } else {
      const fallbackSpun = pickSpunStep1Suggestions(config.step1Questions, templateVars);
      replies = [fallbackSpun.primary || "Lagi bikin konten apa sekarang kak?"];
    }
  }

  return {
    replies,
    nextStage,
    shouldSendLink,
    shouldPausePolite,
    shouldHandoverAdmin,
    reason,
  };
}

/**
 * Generates a natural, context-aware multi-turn reply using fast Groq models.
 * Used by both the live Instagram DM webhook handler and the interactive Basic Studio Simulator.
 */
export async function generateAiCsReply(
  input: GenerateAiCsReplyInput
): Promise<GenerateAiCsReplyOutput> {
  const startedAt = Date.now();
  const config = normalizeAiCsConfig(input.config);
  const currentStage: AiCsFunnelStage = VALID_STAGES.includes(input.currentStage)
    ? input.currentStage
    : "TANYA";
  const linkSentCount = Math.max(0, Number(input.linkSentCount) || 0);
  const userMessage = (input.userMessage || "").trim();

  // Deterministic Anti-Hallucination Shield:
  // Payment/order issues, refund/complaints, or explicit human admin requests are escalated
  // immediately with a calm, verified handover response (zero LLM improvisation risk).
  const sensitiveTrigger = detectSensitiveHandoverTrigger(userMessage);
  if (sensitiveTrigger.matched && sensitiveTrigger.category) {
    const handoverText = buildHandoverReply(
      sensitiveTrigger.category,
      config.toneStyle,
      {
        firstName: input.senderFirstName,
        username: input.senderUsername,
      }
    );
    return {
      replies: [handoverText],
      nextStage: "HANDOVER_ADMIN",
      shouldSendLink: false,
      shouldPausePolite: false,
      shouldHandoverAdmin: true,
      reason: `Eskalasi otomatis ke admin (kategori: ${sensitiveTrigger.category}) untuk mencegah halusinasi pada topik sensitif.`,
      modelUsed: "guardrail/auto-handover",
      latencyMs: Date.now() - startedAt,
    };
  }

  // Deterministic Post-Closing Thank-You Shield:
  // After the link was already sent, short acknowledgments like "Makasih ya kak" or "Oke siap"
  // get a warm natural reply without ever pointing to a phantom link or repeating the button.
  if (linkSentCount >= 1 && isPostLinkClosingAck(userMessage)) {
    const thankYouText = buildPostLinkThankYouReply(config.toneStyle, {
      firstName: input.senderFirstName,
      username: input.senderUsername,
    });
    return {
      replies: [thankYouText],
      nextStage: "PAUSED_POLITE",
      shouldSendLink: false,
      shouldPausePolite: true,
      shouldHandoverAdmin: false,
      reason: "Balasan terima kasih/penutup singkat setelah link terkirim — dijawab hangat tanpa spam link.",
      modelUsed: "guardrail/post-closing-ack",
      latencyMs: Date.now() - startedAt,
    };
  }

  const apiKey = await getGroqApiKey(input.userGroqApiKey);
  if (!apiKey) {
    throw new Error(
      "API Key Groq belum dikonfigurasi (isi di Pengaturan Akun atau konfigurasi default sistem)."
    );
  }

  const historyGapMinutes = computeLastHistoryGapMinutes(input.history);
  const triggerSource: AiCsTriggerSource = input.triggerSource || "DM";
  const systemPrompt = buildAiCsSystemPrompt(
    config,
    currentStage,
    linkSentCount,
    input.senderUsername,
    input.senderFirstName,
    historyGapMinutes,
    triggerSource
  );

  // Build native multi-turn conversation messages (keep up to last 14 messages for speed & clarity)
  const messages: Array<{ role: "system" | "user" | "assistant"; content: string }> = [
    { role: "system", content: systemPrompt },
  ];

  const recentHistory = Array.isArray(input.history) ? input.history.slice(-14) : [];
  for (const msg of recentHistory) {
    if (!msg || typeof msg.text !== "string" || !msg.text.trim()) continue;
    messages.push({
      role: msg.role === "assistant" ? "assistant" : "user",
      content: msg.text.trim().slice(0, 600),
    });
  }

  // Append current incoming user message if not already identical to the last message in history
  const lastInMessages = messages[messages.length - 1];
  if (
    userMessage &&
    !(lastInMessages && lastInMessages.role === "user" && lastInMessages.content === userMessage)
  ) {
    messages.push({
      role: "user",
      content: userMessage.slice(0, 800),
    });
  }

  const fallbackModels = buildFallbackChain(config.model);
  let lastError: Error | null = null;

  for (const modelId of fallbackModels) {
    try {
      const rawContent = await callGroqMultiTurnJson({
        apiKey,
        model: modelId,
        messages,
        temperature: 0.42,
      });

      const cleanedContent = stripThinkingTags(rawContent);
      const parsed = extractJsonFromResponse<RawAiCsModelOutput>(cleanedContent);
      const guarded = applyGuardrails({
        parsed,
        config,
        currentStage,
        linkSentCount,
        userMessage,
        senderUsername: input.senderUsername,
        senderFirstName: input.senderFirstName,
        historyGapMinutes,
      });

      return {
        ...guarded,
        modelUsed: modelId,
        latencyMs: Date.now() - startedAt,
      };
    } catch (err: unknown) {
      const errWithStatus = err as { status?: number; message?: string };
      lastError = err instanceof Error ? err : new Error(String(err));
      console.warn(
        `[AI CS DM] Model ${modelId} failed (${errWithStatus?.status || "err"}): ${lastError.message}. Trying next fallback...`
      );
    }
  }

  throw new Error(
    `Semua model Groq gagal merespon: ${lastError?.message || "Unknown error"}`
  );
}
