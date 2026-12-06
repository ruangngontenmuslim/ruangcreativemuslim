// src/lib/ai/instagramAiCsTypes.ts
// Shared types, presets, and safe normalizers for Instagram DM AI CS (Closing Tanpa Maksa).
// Safe to import from both Client Components and Server/Webhook modules.

export type AiCsModelId =
  | "openai/gpt-oss-120b"
  | "openai/gpt-oss-20b"
  | "qwen/qwen3.8-27b";

export type AiCsDelayRange = "5-10" | "10-20" | "20-35";

export type AiCsToneStyle = "SANTAI_KAK" | "AKRAB_LOGUE" | "SOPAN_SAYA";

export type AiCsFunnelStage =
  | "TANYA"
  | "VALIDASI"
  | "REKOMENDASI"
  | "CLOSING"
  | "PAUSED_POLITE";

export type DmReplyMode = "TEMPLATE" | "AI_CS";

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
  productUrl: string;
  buttonLabel: string;
  step1Questions: string;
  step2ValidationExample: string;
  step3SoftOfferExample: string;
  allowFastTrackLink: boolean;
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
};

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
  productUrl: "https://ruangcreativemuslim.com",
  buttonLabel: "Lihat Detail & Akses",
  step1Questions:
    "Lagi bikin konten apa sekarang?\nBiasanya pakai narasi suara atau teks doang?",
  step2ValidationExample:
    "Relate banget sih, banyak kreator juga capek di bagian rekaman & retake berkali-kali.",
  step3SoftOfferExample:
    "Kalau mau coba biar gak ribet di VO tapi konten tetap hidup, aku bisa share aksesnya. Mau aku kirim detailnya?",
  allowFastTrackLink: true,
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
    productUrl:
      typeof input.productUrl === "string"
        ? input.productUrl
        : DEFAULT_AI_CS_CONFIG.productUrl,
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
