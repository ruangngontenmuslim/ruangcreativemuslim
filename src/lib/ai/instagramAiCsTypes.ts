// src/lib/ai/instagramAiCsTypes.ts
// Shared types, presets, and safe normalizers for Instagram DM AI CS (Closing Tanpa Maksa).
// Safe to import from both Client Components and Server/Webhook modules.

export type AiCsModelId =
  | "openai/gpt-oss-120b"
  | "openai/gpt-oss-20b"
  | "qwen/qwen3.8-27b";

export type AiCsDelayRange = "5-10" | "10-20" | "20-35";

export type AiCsToneStyle = "SANTAI_KAK" | "AKRAB_LOGUE" | "SOPAN_SAYA";

export type AiCsLinkDeliveryFormat = "TEXT_LINK" | "BUTTON_AND_TEXT" | "BUTTON_ONLY";

export type AiCsFunnelStage =
  | "TANYA"
  | "VALIDASI"
  | "REKOMENDASI"
  | "CLOSING"
  | "PAUSED_POLITE"
  | "HANDOVER_ADMIN";

export type DmReplyMode = "TEMPLATE" | "AI_CS";

export type AiCsTriggerSource = "DM" | "STORY_REPLY" | "STORY_MENTION";

export const AI_CS_SUPPORTED_TRIGGER_TYPES = [
  "DM",
  "SPECIFIC_STORY",
  "ALL_STORIES",
  "STORY_MENTION",
] as const;

export const STORY_TRIGGER_TYPES = [
  "SPECIFIC_STORY",
  "ALL_STORIES",
  "STORY_MENTION",
] as const;

export function isAiCsSupportedTriggerType(triggerType?: string | null): boolean {
  if (!triggerType) return false;
  return (AI_CS_SUPPORTED_TRIGGER_TYPES as readonly string[]).includes(triggerType);
}

export function isStoryTriggerType(triggerType?: string | null): boolean {
  if (!triggerType) return false;
  return (STORY_TRIGGER_TYPES as readonly string[]).includes(triggerType);
}

export const STORY_MENTION_SYNTHETIC_MESSAGE =
  "[User baru saja me-mention akun ini di Instagram Story mereka tanpa teks tambahan]";

export interface AiCsChatMessage {
  role: "user" | "assistant";
  text: string;
  timestamp?: string;
  stage?: AiCsFunnelStage;
  sentLink?: boolean;
}

export interface AiCsConfig {
  model: AiCsModelId;
  delayRange: AiCsDelayRange;
  toneStyle: AiCsToneStyle;
  productName: string;
  productSolution: string;
  productPriceInfo: string;
  productFaq: string;
  productBoundaries: string;
  productUrl: string;
  linkDeliveryFormat: AiCsLinkDeliveryFormat;
  buttonLabel: string;
  step1Questions: string;
  step2ValidationExample: string;
  step3SoftOfferExample: string;
  allowFastTrackLink: boolean;
  allowStoryFallback: boolean;
  storyContext: string;
  enableLinkTracking: boolean;
  humanTakeoverHours: 6 | 12 | 24;
  maxRepliesPer24h: number;
  extraInstructions: string;
}

export const AI_CS_MODEL_OPTIONS: Array<{
  id: AiCsModelId;
  label: string;
  badge: string;
  description: string;
}> = [
  {
    id: "openai/gpt-oss-120b",
    label: "OpenAI 120B (Groq)",
    badge: "Rekomendasi",
    description: "Paling natural, empatik, dan konsisten mengikuti alur 4 tahap",
  },
  {
    id: "openai/gpt-oss-20b",
    label: "OpenAI 20B (Groq)",
    badge: "Super Cepat",
    description: "Respon super ringan & kilat untuk volume DM tinggi",
  },
  {
    id: "qwen/qwen3.8-27b",
    label: "Qwen 3.8 (Groq)",
    badge: "Cepat & Luwes",
    description: "Gaya bahasa Indonesia sangat cair untuk ngobrol santai",
  },
];

export const AI_CS_DELAY_OPTIONS: Array<{
  value: AiCsDelayRange;
  label: string;
  hint: string;
  minSec: number;
  maxSec: number;
}> = [
  {
    value: "5-10",
    label: "5 – 10 detik",
    hint: "Responsif cepat, tetap acak agar tidak terdeteksi bot",
    minSec: 5,
    maxSec: 10,
  },
  {
    value: "10-20",
    label: "10 – 20 detik (Rekomendasi)",
    hint: "Jeda natural seperti manusia membaca & mengetik balasan",
    minSec: 10,
    maxSec: 20,
  },
  {
    value: "20-35",
    label: "20 – 35 detik (Ultra Aman)",
    hint: "Paling aman untuk akun trafik tinggi agar bebas risiko spam",
    minSec: 20,
    maxSec: 35,
  },
];

export const AI_CS_TONE_OPTIONS: Array<{
  value: AiCsToneStyle;
  label: string;
  sample: string;
}> = [
  {
    value: "SANTAI_KAK",
    label: "Santai & Hangat (Aku / Kak)",
    sample: "Halo kak! Lagi bikin konten apa sekarang? Biasanya pakai narasi atau teks doang?",
  },
  {
    value: "AKRAB_LOGUE",
    label: "Akrab Kreator (Gue / Lo)",
    sample: "Lo biasa bikin konten apa sekarang? Narasi suara atau teks doang?",
  },
  {
    value: "SOPAN_SAYA",
    label: "Ramah & Sopan (Saya / Kak)",
    sample: "Halo Kak, boleh tahu sekarang lagi fokus bikin konten jenis apa ya?",
  },
];

export const AI_CS_STAGE_META: Record<
  AiCsFunnelStage,
  { step: string; label: string; colorClass: string }
> = {
  TANYA: {
    step: "Step 1",
    label: "Tanya Santai",
    colorClass: "bg-sky-500/15 text-sky-600 dark:text-sky-400 border-sky-500/30",
  },
  VALIDASI: {
    step: "Step 2",
    label: "Validasi Masalah",
    colorClass: "bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/30",
  },
  REKOMENDASI: {
    step: "Step 3",
    label: "Rekomendasi Halus",
    colorClass: "bg-violet-500/15 text-violet-600 dark:text-violet-400 border-violet-500/30",
  },
  CLOSING: {
    step: "Step 4",
    label: "Closing & Link",
    colorClass: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30",
  },
  PAUSED_POLITE: {
    step: "Selesai",
    label: "Jeda Ramah",
    colorClass: "bg-gray-500/15 text-gray-600 dark:text-gray-400 border-gray-500/30",
  },
  HANDOVER_ADMIN: {
    step: "Admin",
    label: "Eskalasi Admin",
    colorClass: "bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/30",
  },
};

export const AI_CS_LINK_FORMAT_OPTIONS: Array<{
  value: AiCsLinkDeliveryFormat;
  label: string;
  badge: string;
  hint: string;
}> = [
  {
    value: "TEXT_LINK",
    label: "Teks + Link Langsung",
    badge: "Paling Aman",
    hint: "100% muncul & bisa diklik di semua HP (termasuk IG Lite & IG versi lama), terasa paling natural.",
  },
  {
    value: "BUTTON_AND_TEXT",
    label: "Tombol + Link Cadangan",
    badge: "Hybrid",
    hint: "Kirim tombol resmi lalu 1 teks pendek cadangan berisi link kalau tombol tidak tampil di HP customer.",
  },
  {
    value: "BUTTON_ONLY",
    label: "Tombol Saja (Button)",
    badge: "Klasik",
    hint: "Hanya kirim tombol resmi Instagram (di sebagian IG Lite / versi lama kadang tidak terlihat).",
  },
];

export const DEFAULT_AI_CS_CONFIG: AiCsConfig = {
  model: "openai/gpt-oss-120b",
  delayRange: "10-20",
  toneStyle: "SANTAI_KAK",
  productName: "Magic Voice",
  productSolution:
    "Bikin voice over (VO) konten yang natural langsung dari script tanpa ribet rekaman suara atau retake berkali-kali.",
  productPriceInfo:
    "Akses sekali bayar (lifetime), tanpa biaya langganan bulanan. Detail paket & bonus lengkap ada di halaman aksesnya.",
  productFaq:
    "Bisa dipakai lewat HP maupun laptop, cocok untuk pemula & konten faceless, sudah dilengkapi video panduan praktis.",
  productBoundaries:
    "Tidak ada sistem cicilan, tidak ada refund (karena produk digital langsung terbuka penuh), tidak menjanjikan hasil instan atau garansi pasti viral/kaya.",
  productUrl: "https://ruangcreativemuslim.com",
  linkDeliveryFormat: "TEXT_LINK",
  buttonLabel: "Lihat Detail & Akses",
  step1Questions:
    "Lagi bikin konten apa sekarang?\nBiasanya pakai narasi suara atau teks doang?",
  step2ValidationExample:
    "Relate banget sih, banyak kreator juga capek di bagian rekaman & retake berkali-kali.",
  step3SoftOfferExample:
    "Kalau mau coba biar gak ribet di VO tapi konten tetap hidup, aku bisa share aksesnya. Mau aku kirim detailnya?",
  allowFastTrackLink: true,
  allowStoryFallback: true,
  storyContext: "",
  enableLinkTracking: true,
  humanTakeoverHours: 12,
  maxRepliesPer24h: 12,
  extraInstructions: "",
};

export function normalizeAiCsConfig(raw?: Partial<AiCsConfig> | null): AiCsConfig {
  const input = raw && typeof raw === "object" ? raw : {};

  const validModels: AiCsModelId[] = [
    "openai/gpt-oss-120b",
    "openai/gpt-oss-20b",
    "qwen/qwen3.8-27b",
  ];
  const model: AiCsModelId = validModels.includes(input.model as AiCsModelId)
    ? (input.model as AiCsModelId)
    : DEFAULT_AI_CS_CONFIG.model;

  const validDelays: AiCsDelayRange[] = ["5-10", "10-20", "20-35"];
  const delayRange: AiCsDelayRange = validDelays.includes(input.delayRange as AiCsDelayRange)
    ? (input.delayRange as AiCsDelayRange)
    : DEFAULT_AI_CS_CONFIG.delayRange;

  const validTones: AiCsToneStyle[] = ["SANTAI_KAK", "AKRAB_LOGUE", "SOPAN_SAYA"];
  const toneStyle: AiCsToneStyle = validTones.includes(input.toneStyle as AiCsToneStyle)
    ? (input.toneStyle as AiCsToneStyle)
    : DEFAULT_AI_CS_CONFIG.toneStyle;

  const validLinkFormats: AiCsLinkDeliveryFormat[] = [
    "TEXT_LINK",
    "BUTTON_AND_TEXT",
    "BUTTON_ONLY",
  ];
  const linkDeliveryFormat: AiCsLinkDeliveryFormat = validLinkFormats.includes(
    input.linkDeliveryFormat as AiCsLinkDeliveryFormat
  )
    ? (input.linkDeliveryFormat as AiCsLinkDeliveryFormat)
    : DEFAULT_AI_CS_CONFIG.linkDeliveryFormat;

  const validTakeoverHours: Array<6 | 12 | 24> = [6, 12, 24];
  const humanTakeoverHours: 6 | 12 | 24 = validTakeoverHours.includes(
    Number(input.humanTakeoverHours) as 6 | 12 | 24
  )
    ? (Number(input.humanTakeoverHours) as 6 | 12 | 24)
    : DEFAULT_AI_CS_CONFIG.humanTakeoverHours;

  const rawMaxReplies = Number(input.maxRepliesPer24h);
  const maxRepliesPer24h = Number.isFinite(rawMaxReplies)
    ? Math.max(3, Math.min(30, Math.round(rawMaxReplies)))
    : DEFAULT_AI_CS_CONFIG.maxRepliesPer24h;

  return {
    model,
    delayRange,
    toneStyle,
    productName:
      typeof input.productName === "string"
        ? input.productName
        : DEFAULT_AI_CS_CONFIG.productName,
    productSolution:
      typeof input.productSolution === "string"
        ? input.productSolution
        : DEFAULT_AI_CS_CONFIG.productSolution,
    productPriceInfo:
      typeof input.productPriceInfo === "string"
        ? input.productPriceInfo
        : DEFAULT_AI_CS_CONFIG.productPriceInfo,
    productFaq:
      typeof input.productFaq === "string"
        ? input.productFaq
        : DEFAULT_AI_CS_CONFIG.productFaq,
    productBoundaries:
      typeof input.productBoundaries === "string"
        ? input.productBoundaries
        : "",
    productUrl:
      typeof input.productUrl === "string"
        ? input.productUrl
        : DEFAULT_AI_CS_CONFIG.productUrl,
    linkDeliveryFormat,
    buttonLabel:
      typeof input.buttonLabel === "string" && input.buttonLabel.trim()
        ? input.buttonLabel
        : DEFAULT_AI_CS_CONFIG.buttonLabel,
    step1Questions:
      typeof input.step1Questions === "string"
        ? input.step1Questions
        : DEFAULT_AI_CS_CONFIG.step1Questions,
    step2ValidationExample:
      typeof input.step2ValidationExample === "string"
        ? input.step2ValidationExample
        : DEFAULT_AI_CS_CONFIG.step2ValidationExample,
    step3SoftOfferExample:
      typeof input.step3SoftOfferExample === "string"
        ? input.step3SoftOfferExample
        : DEFAULT_AI_CS_CONFIG.step3SoftOfferExample,
    allowFastTrackLink:
      typeof input.allowFastTrackLink === "boolean"
        ? input.allowFastTrackLink
        : DEFAULT_AI_CS_CONFIG.allowFastTrackLink,
    allowStoryFallback:
      typeof input.allowStoryFallback === "boolean"
        ? input.allowStoryFallback
        : DEFAULT_AI_CS_CONFIG.allowStoryFallback,
    storyContext:
      typeof input.storyContext === "string" ? input.storyContext : "",
    enableLinkTracking:
      typeof input.enableLinkTracking === "boolean"
        ? input.enableLinkTracking
        : DEFAULT_AI_CS_CONFIG.enableLinkTracking,
    humanTakeoverHours,
    maxRepliesPer24h,
    extraInstructions:
      typeof input.extraInstructions === "string" ? input.extraInstructions : "",
  };
}

export function getRandomDelayMs(delayRange: AiCsDelayRange): number {
  const option =
    AI_CS_DELAY_OPTIONS.find((d) => d.value === delayRange) || AI_CS_DELAY_OPTIONS[1];
  const minMs = option.minSec * 1000;
  const maxMs = option.maxSec * 1000;
  return Math.floor(minMs + Math.random() * (maxMs - minMs + 1));
}

/**
 * Resolves Spintax expressions like `{Halo|Hai|Assalamualaikum}` (including nested groups).
 * Requires at least one `|` separator inside `{...}` so non-spintax braces are never corrupted.
 */
export function parseAiCsSpintax(text: string): string {
  if (!text || typeof text !== "string") return "";
  let result = text;
  const spintaxPattern = /\{([^{}|]+\|[^{}]+)\}/g;
  let guard = 0;
  while (spintaxPattern.test(result) && guard < 10) {
    spintaxPattern.lastIndex = 0;
    result = result.replace(spintaxPattern, (_match, group: string) => {
      const options = group
        .split("|")
        .map((part) => part.trim())
        .filter((part) => part.length > 0);
      if (options.length === 0) return "";
      return options[Math.floor(Math.random() * options.length)];
    });
    guard += 1;
  }
  return result;
}

/**
 * Resolves dynamic IG variables (`{first_name}`, `@{username}`, `{username}`, `{full_name}`)
 * and Spintax `{opsi1|opsi2|opsi3}` cleanly while preserving line breaks.
 */
export function resolveAiCsTemplateVars(
  text: string,
  opts?: { firstName?: string | null; username?: string | null }
): string {
  if (!text || typeof text !== "string") return "";

  const rawUsername = (opts?.username || "").trim().replace(/^@+/, "");
  const cleanUsername = rawUsername ? `@${rawUsername}` : "kak";
  const rawFullName = (opts?.firstName || "").trim();
  const cleanFullName = rawFullName || rawUsername || "Kak";
  const firstWord = cleanFullName.split(/\s+/)[0]?.trim() || "Kak";
  const cleanFirstName = firstWord.replace(/^@+/, "") || "Kak";

  let resolved = text
    .replace(/@\{username\}/gi, cleanUsername)
    .replace(/\{username\}/gi, cleanUsername)
    .replace(/\[Nama Pengguna\]/gi, cleanUsername)
    .replace(/\{first_name\}/gi, cleanFirstName)
    .replace(/\[Nama Depan\]/gi, cleanFirstName)
    .replace(/\{full_name\}/gi, cleanFullName)
    .replace(/\[Nama Lengkap\]/gi, cleanFullName);

  resolved = parseAiCsSpintax(resolved);

  // Prevent awkward duplicated "Kak kak" when firstName falls back to "Kak"
  resolved = resolved
    .replace(/\b(kak)\s+\1\b/gi, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/[ \t]+([?!.,])/g, "$1")
    .trim();

  return resolved;
}

/**
 * Resolves multi-line Step 1 questions with variables & Spintax and randomly chooses
 * one primary angle for the current conversation so repeated identical DMs get diverse openers.
 */
export function pickSpunStep1Suggestions(
  rawStep1: string,
  opts?: { firstName?: string | null; username?: string | null }
): { primary: string; alternatives: string[] } {
  const lines = (rawStep1 || "")
    .split("\n")
    .map((line) => resolveAiCsTemplateVars(line.trim(), opts))
    .filter(Boolean);

  if (lines.length === 0) {
    return {
      primary: resolveAiCsTemplateVars(
        "{Halo|Hai} {first_name}, lagi bikin konten apa sekarang?",
        opts
      ),
      alternatives: [],
    };
  }

  const primaryIndex = Math.floor(Math.random() * lines.length);
  const primary = lines[primaryIndex];
  const alternatives = lines.filter((_, idx) => idx !== primaryIndex);

  return { primary, alternatives };
}

export type HandoverTriggerCategory =
  | "PAYMENT_ORDER"
  | "REFUND_COMPLAINT"
  | "ASK_HUMAN"
  | null;

const PAYMENT_ORDER_HANDOVER_REGEX =
  /\b((sudah|udah|udh|sdh)\s+(bayar|transfer|tf|checkout|co|beli|lunas|order)|bukti\s+(transfer|bayar|tf)|belum\s+masuk|akses\s+belum|email\s+belum|link\s+akses\s+(error|rusak|tidak\s+bisa|gabisa|gak\s+bisa)|gagal\s+(bayar|checkout|transaksi|transfer)|error\s+(bayar|checkout|payment)|transaksi\s+(gagal|pending|error)|saldo\s+kepotong|terpotong\s+dua\s+kali|double\s+charge)\b/i;

const REFUND_COMPLAINT_HANDOVER_REGEX =
  /\b(minta\s+refund|ajukan\s+refund|mau\s+refund|balikin\s+uang|kembalikan\s+uang|komplain|kecewa\s+banget|penipuan|nipu|scam|parah\s+banget)\b/i;

const ASK_HUMAN_HANDOVER_REGEX =
  /\b(bicara\s+(sama|dengan)\s+(admin|owner|orang|manusia)|chat\s+(sama|dengan)\s+(admin|owner|orang\s+asli)|minta\s+admin|hubungin\s+admin|cs\s+asli|manusia\s+asli|mau\s+sama\s+admin)\b/i;

/**
 * Deterministically detects payment/order issues, refund/complaints, or explicit requests
 * to speak with a human admin so AI never improvises or hallucinates on sensitive topics.
 */
export function detectSensitiveHandoverTrigger(text: string): {
  matched: boolean;
  category: HandoverTriggerCategory;
} {
  const clean = (text || "").trim();
  if (!clean) return { matched: false, category: null };

  if (PAYMENT_ORDER_HANDOVER_REGEX.test(clean)) {
    return { matched: true, category: "PAYMENT_ORDER" };
  }
  if (REFUND_COMPLAINT_HANDOVER_REGEX.test(clean)) {
    return { matched: true, category: "REFUND_COMPLAINT" };
  }
  if (ASK_HUMAN_HANDOVER_REGEX.test(clean)) {
    return { matched: true, category: "ASK_HUMAN" };
  }
  return { matched: false, category: null };
}

export function buildHandoverReply(
  category: Exclude<HandoverTriggerCategory, null>,
  toneStyle: AiCsToneStyle,
  opts?: { firstName?: string | null; username?: string | null }
): string {
  let template: string;
  if (category === "PAYMENT_ORDER") {
    template =
      toneStyle === "AKRAB_LOGUE"
        ? "Siap {first_name}, makasih udah konfirmasi ya 🙏 Biar langsung dicek datanya dengan aman, gue terusin pesan ini ke admin utama biar segera dibantu ya."
        : "Siap {first_name}, terima kasih sudah konfirmasi ya 🙏 Biar datanya dicek langsung dengan aman, aku teruskan pesan ini ke admin utama supaya segera dibantu ya kak.";
  } else if (category === "REFUND_COMPLAINT") {
    template =
      toneStyle === "AKRAB_LOGUE"
        ? "Mohon maaf atas ketidaknyamanannya ya {first_name} 🙏 Pesan ini langsung gue terusin ke admin utama biar segera dicek dan dibantu langsung ya."
        : "Mohon maaf atas ketidaknyamanannya ya {first_name} 🙏 Pesan ini langsung aku teruskan ke admin utama agar segera dicek dan dibantu langsung ya kak.";
  } else {
    template =
      toneStyle === "AKRAB_LOGUE"
        ? "Siap {first_name}, gue terusin chat ini langsung ke admin ya biar bisa lanjut ngobrol langsung 🙏"
        : "Siap {first_name}, aku teruskan chat ini langsung ke admin ya biar segera dibalas langsung oleh tim kami 🙏";
  }

  return resolveAiCsTemplateVars(template, opts);
}

/**
 * Strips raw Markdown formatting (`**bold**`, `__bold__`, `` `code` ``, heading `#`)
 * so Instagram DM bubbles look 100% typed by a real human across iOS, Android, and IG Lite.
 */
export function stripAiCsMarkdown(text: string): string {
  if (!text || typeof text !== "string") return "";
  return text
    .replace(/\*\*([^*\n]+)\*\*/g, "$1")
    .replace(/__([^_\n]+)__/g, "$1")
    .replace(/`([^`\n]+)`/g, "$1")
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .trim();
}

const POST_LINK_ACK_KEYWORDS_REGEX =
  /\b(makasih|makasi|terima\s*kasih|trims|thanks|thank\s*you|thx|tq|oke|ok|okay|okey|siap|sip|sipp|baik|mantap|keren|alhamdulillah|noted|jazakallah|syukron)\b/i;

const QUESTION_OR_FOLLOWUP_INTENT_REGEX =
  /[?]|\b(berapa|gimana|gmn|bagaimana|bgm|kapan|dimana|di\s*mana|apa\s+(itu|aja|saja)|apakah|bisa\s+(gak|nggak|tidak)|link(nya)?|kirim\s*ulang|mana\s*link|add[\s-]*on(nya)?|addon(nya)?|bayar(nya)?|transfer(nya)?|checkout(nya)?|cara(nya)?|daftar(nya)?|beli(nya)?|cicil(an|annya)?|refund|garansi(nya)?|error|gagal|kendala(nya)?|masalah(nya)?|tanya|nanya|tapi|tetapi|namun|bingung|malu|belum\s+pernah|susah|sulit|materi(nya)?|bonus(nya)?|ebook(nya)?|video(nya)?|harga(nya)?|promo(nya)?|diskon(nya)?|gratis|berbayar|mahal|murah)\b/i;

/**
 * Detects short thank-you / acknowledgment replies after the link has already been sent
 * (e.g. "Makasih ya kak", "Oke siap kak", "🙏") so the bot responds warmly instead of
 * re-sending phantom link pointers.
 */
export function isPostLinkClosingAck(text: string): boolean {
  const clean = (text || "").trim();
  if (!clean || clean.length > 75) return false;
  if (QUESTION_OR_FOLLOWUP_INTENT_REGEX.test(clean)) return false;

  // Emoji-only acknowledgment
  if (/^[🙏👍👌😊😁🙌❤️✨🤝🥰😍!.,\s]+$/u.test(clean)) return true;

  return POST_LINK_ACK_KEYWORDS_REGEX.test(clean);
}

export function buildPostLinkThankYouReply(
  toneStyle: AiCsToneStyle,
  opts?: { firstName?: string | null; username?: string | null }
): string {
  const template =
    toneStyle === "AKRAB_LOGUE"
      ? "{Sama-sama|Santai aja} {first_name}! {Semoga cocok dan lancar praktekinnya ya|Semoga bermanfaat ya}, kalau nanti ada yang mau ditanyain tinggal DM lagi aja 🙌"
      : "{Sama-sama|Terima kasih kembali} {first_name}! {Semoga bermanfaat dan lancar praktekinnya ya|Semoga cocok ya kak}, kalau nanti ada yang mau ditanyain tinggal kabarin lagi aja 🙌";
  return resolveAiCsTemplateVars(template, opts);
}

/**
 * Checks whether a text bubble points to a link/button underneath (e.g. "klik tombol di bawah 👇").
 * Used to strip phantom button/link pointers when guardrails intentionally suppressed link delivery.
 */
export function isPhantomLinkPointerBubble(text: string): boolean {
  const clean = (text || "").trim();
  if (!clean) return false;
  return (
    /\b(berikut\s+link|ini\s+link|link\s+(pembelian|akses|detail|checkout)|klik\s+(tombol|link)\s*(di\s*bawah)?|tinggal\s+klik\s+(tombol|di\s*bawah|ya\s+kak))\b/i.test(
      clean
    ) && !/https?:\/\//i.test(clean)
  );
}

export const AI_CS_SENDING_MARKER_PREFIX = "__SENDING__:";

export function buildSendingLockMarker(ttlMs: number, nowMs: number = Date.now()): string {
  return `${AI_CS_SENDING_MARKER_PREFIX}${nowMs + ttlMs}`;
}

export function stripSendingLockMarkers(storedIds: string[]): string[] {
  if (!Array.isArray(storedIds)) return [];
  return storedIds.filter(
    (id) => typeof id === "string" && !id.startsWith(AI_CS_SENDING_MARKER_PREFIX)
  );
}

export function hasActiveSendingLockMarker(
  storedIds: string[],
  nowMs: number = Date.now()
): boolean {
  if (!Array.isArray(storedIds)) return false;
  for (const entry of storedIds) {
    if (typeof entry === "string" && entry.startsWith(AI_CS_SENDING_MARKER_PREFIX)) {
      const expiresAt = Number(entry.slice(AI_CS_SENDING_MARKER_PREFIX.length));
      if (Number.isFinite(expiresAt) && expiresAt > nowMs) {
        return true;
      }
    }
  }
  return false;
}

/**
 * 4-layer cross-instance echo classifier used across Vercel serverless instances
 * to prevent false-positive Human Takeover when Meta reflects our bot's own messages.
 */
export function isBotOwnedEchoEvent(params: {
  mid?: string | null;
  appId?: string | number | null;
  echoText?: string | null;
  storedBotIds: string[];
  recentHistory: AiCsChatMessage[];
  nowMs?: number;
}): { isBot: boolean; reason: string } {
  const nowMs = params.nowMs ?? Date.now();
  const mid = (params.mid || "").trim();
  const echoText = (params.echoText || "").trim();

  // Layer 1: Meta includes `message.app_id` on API/bot-sent messages; manual IG app messages omit it
  if (params.appId !== undefined && params.appId !== null && String(params.appId).trim() !== "") {
    return { isBot: true, reason: "meta_app_id" };
  }

  // Layer 2: Cross-instance DB sending lock marker written BEFORE calling Meta Graph API
  if (hasActiveSendingLockMarker(params.storedBotIds, nowMs)) {
    return { isBot: true, reason: "db_sending_lock" };
  }

  // Layer 3: Exact message_id already persisted in botSentMessageIds
  if (mid && params.storedBotIds.includes(mid)) {
    return { isBot: true, reason: "stored_mid" };
  }

  // Layer 4: Echo text matches one of the bot's own assistant replies within the last 90 seconds
  if (echoText && Array.isArray(params.recentHistory)) {
    const normalizedEcho = echoText.replace(/\s+/g, " ").trim();
    const recentAssistantMsgs = params.recentHistory
      .filter((m) => m.role === "assistant" && typeof m.text === "string" && m.text.trim())
      .slice(-6);

    for (const msg of recentAssistantMsgs) {
      const tsMs = msg.timestamp ? new Date(msg.timestamp).getTime() : 0;
      if (tsMs > 0 && nowMs - tsMs > 90_000) continue;
      const normalizedBot = msg.text.replace(/\s+/g, " ").trim();
      if (
        normalizedEcho === normalizedBot ||
        (normalizedBot.length >= 12 && normalizedEcho.startsWith(normalizedBot))
      ) {
        return { isBot: true, reason: "recent_bot_text_match" };
      }
    }
  }

  return { isBot: false, reason: "manual_owner_reply" };
}

const SIMPLE_LEAD_OPENER_REGEX =
  /^(ass?all?amualaikum|salam|halo|hallo|hai|hey|hi|pagi|siang|sore|malam|permisi|link|linknya|mau|info|spill|detail|harga|cara|minat|tertarik|ikut|daftar)(\s+(kak|kakak|min|admin|bro|sis|mas|mbak|mba|dong|donk|ya|nih|nya|link|linknya|info|detail|paket|produk))*[!?.,\s🙏😊🔥✨]*$/iu;

const EXPLICIT_CHECKOUT_SPECIFIER_REGEX =
  /\b(cara\s*(beli|bayar|order|checkout|daftar|transfer)|langsung\s*(checkout|beli|order|kirim\s*link)|mau\s*(checkout|beli\s*sekarang|order\s*sekarang)|link\s*(beli|checkout|order|pembelian))\b/i;

/**
 * Detects short, generic DM lead openers like "Link", "Link kak", "Mau", "Info", "Halo"
 * that should enter Step 1 (TANYA) and NEVER trigger HANDOVER_ADMIN or premature link spam.
 */
export function isSimpleLeadOpener(text: string): boolean {
  const clean = (text || "").trim();
  if (!clean || clean.length > 48) return false;
  if (EXPLICIT_CHECKOUT_SPECIFIER_REGEX.test(clean)) return false;
  return SIMPLE_LEAD_OPENER_REGEX.test(clean);
}

/**
 * Detects ambiguous "how does it work / gimana caranya?" questions that don't specify
 * whether the user means "how to start faceless content / earn" vs "how to purchase/access".
 */
export function isAmbiguousHowToQuestion(text: string): boolean {
  const clean = (text || "").trim();
  if (!clean || clean.length > 90) return false;
  if (EXPLICIT_CHECKOUT_SPECIFIER_REGEX.test(clean)) return false;
  return /\b(gimana|gmn|bagaimana|bgm)\s+(sih\s+|nih\s+|kak\s+)?(caranya|cara\s*nya|mulainya|sistemnya|kerjanya)\b|\b(caranya|cara\s*nya)\s+(gimana|gmn|bagaimana|bgm)\b|\bboleh\s+tau(\s+kak)?\s+(gimana|gmn|bagaimana)\s+(caranya|cara\s*nya)\b/i.test(
    clean
  );
}

/**
 * Computes elapsed minutes between the previous turn in conversation history and now.
 * Skips trailing current-turn `user` messages appended within the last 2 minutes
 * (covering webhook 5–35s anti-spam delay + message batching) so a resumed chat
 * >=30 minutes later (e.g. Vanish Mode or next-hour follow-up) is detected reliably.
 */
export function computeLastHistoryGapMinutes(
  history: AiCsChatMessage[],
  nowMs: number = Date.now()
): number {
  if (!Array.isArray(history) || history.length === 0) return 0;

  let idx = history.length - 1;
  // Skip consecutive trailing current-turn user messages appended <= 2 minutes ago
  while (idx >= 0 && history[idx]?.role === "user") {
    const ts = history[idx]?.timestamp ? new Date(history[idx].timestamp as string).getTime() : 0;
    if (!Number.isFinite(ts) || ts <= 0) {
      idx--;
      continue;
    }
    const diffMs = nowMs - ts;
    if (diffMs >= 0 && diffMs <= 120_000) {
      idx--;
      continue;
    }
    break;
  }

  for (let i = idx; i >= 0; i--) {
    const ts = history[i]?.timestamp ? new Date(history[i].timestamp as string).getTime() : 0;
    if (!Number.isFinite(ts) || ts <= 0) continue;
    const diffMs = nowMs - ts;
    return Math.max(0, Math.floor(diffMs / 60_000));
  }

  return 0;
}

export function buildAmbiguityClarificationReply(
  toneStyle: AiCsToneStyle,
  productName: string,
  opts?: { firstName?: string | null; username?: string | null }
): string {
  const cleanProduct = (productName || "paketnya").trim();
  const template =
    toneStyle === "AKRAB_LOGUE"
      ? "{Biar gak salah tangkap|Biar nyambung} {first_name}, maksud lo gimana cara mulai ngonten faceless biar bisa cuan dari nol, atau cara akses " +
        cleanProduct +
        " nih?"
      : "{Biar gak salah tangkap ya|Biar makin pas ya} kak {first_name}, maksudnya gimana cara mulai ngonten faceless dari nol biar bisa cuan, atau cara akses " +
        cleanProduct +
        " ya?";
  return resolveAiCsTemplateVars(template, opts);
}
