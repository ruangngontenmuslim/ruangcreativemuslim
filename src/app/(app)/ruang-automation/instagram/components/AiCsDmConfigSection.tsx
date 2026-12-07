"use client";

import React, { useState } from "react";
import {
  Bot,
  ChevronDown,
  Clock,
  Cpu,
  Info,
  Link2,
  MessageSquareText,
  ShieldCheck,
  Sparkles,
  UserCheck,
  Zap,
} from "lucide-react";
import { Switch } from "@/components/ui/Switch";
import {
  AI_CS_DELAY_OPTIONS,
  AI_CS_LINK_FORMAT_OPTIONS,
  AI_CS_MODEL_OPTIONS,
  AI_CS_TONE_OPTIONS,
  AiCsConfig,
  normalizeAiCsConfig,
} from "@/lib/ai/instagramAiCsTypes";

interface AiCsDmFormData {
  triggerCommentType?: "KEYWORDS" | "ALL";
  keywordRule?: "Contains" | "Match" | "Starts with" | string;
  keywords?: string;
  aiCsConfig?: Partial<AiCsConfig> | null;
  [key: string]: unknown;
}

interface AiCsDmConfigSectionProps {
  ruleFormData: AiCsDmFormData;
  setRuleFormData: (data: AiCsDmFormData) => void;
  targetKind?: "DM" | "STORY" | "STORY_MENTION";
}

export function AiCsDmConfigSection({
  ruleFormData,
  setRuleFormData,
  targetKind = "DM",
}: AiCsDmConfigSectionProps) {
  const [showAdvancedFunnel, setShowAdvancedFunnel] = useState(false);

  const aiConfig: AiCsConfig = normalizeAiCsConfig(ruleFormData.aiCsConfig);
  const isStoryKind = targetKind === "STORY" || targetKind === "STORY_MENTION";
  const isStoryMentionKind = targetKind === "STORY_MENTION";

  const updateAiConfig = (patch: Partial<AiCsConfig>) => {
    setRuleFormData({
      ...ruleFormData,
      aiCsConfig: {
        ...aiConfig,
        ...patch,
      },
    });
  };

  return (
    <div className="space-y-5 pt-2 animate-in fade-in duration-200">
      {/* Banner Info Singkat */}
      <div className="p-3.5 rounded-xl bg-gradient-to-br from-violet-500/10 via-indigo-500/5 to-orange-500/5 border border-violet-500/20 space-y-2">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 rounded-lg bg-violet-600 text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="w-3.5 h-3.5" />
          </div>
          <span className="text-xs font-bold text-gray-900 dark:text-white">
            Alur 4 Tahap: Closing Tanpa Maksa
          </span>
        </div>
        <div className="grid grid-cols-4 gap-1.5 text-center">
          {[
            { num: "1", label: "Tanya" },
            { num: "2", label: "Validasi" },
            { num: "3", label: "Solusi" },
            { num: "4", label: "Closing" },
          ].map((step) => (
            <div
              key={step.num}
              className="px-1.5 py-1 rounded-lg bg-white/80 dark:bg-[#141B31]/80 border border-violet-500/15 text-[10px] font-bold text-gray-700 dark:text-gray-200"
            >
              <span className="text-violet-600 dark:text-violet-400 mr-1">{step.num}.</span>
              {step.label}
            </div>
          ))}
        </div>
        <p className="text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
          {isStoryKind
            ? "Percakapan yang masuk dari aturan Story ini terisolasi khusus di AI CS Story ini (tidak bercampur dengan AI CS DM). AI akan mengajak ngobrol santai, memvalidasi kendala audiens, lalu mengirim akses setelah mereka setuju."
            : "AI tidak langsung spam link di awal. AI akan mengajak ngobrol santai, memvalidasi kendala audiens, merekomendasikan produk, lalu mengirim tombol akses setelah mereka setuju."}
        </p>
      </div>

      {/* SECTION A: PEMICU AWAL */}
      <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-[#2C3246]">
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            {isStoryMentionKind
              ? "1. Pemicu Story Mention"
              : isStoryKind
              ? "1. Pemicu Balasan Story"
              : "1. Pemicu Percakapan DM"}
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            {isStoryMentionKind
              ? "Setiap kali akun kamu di-mention di Story orang lain (sesuai pengaturan Frekuensi di atas), AI CS Story ini akan menyapa hangat dan melanjutkan obrolan di DM secara terisolasi."
              : isStoryKind
              ? "Tentukan balasan Story seperti apa yang mulai dilayani AI CS Story ini. Chat lanjutan di DM otomatis tetap ditangani AI CS Story ini tanpa tercampur AI CS DM."
              : "Tentukan DM masuk seperti apa yang akan mulai dilayani AI CS. Balasan lanjutan user akan otomatis nyambung tanpa perlu ulang kata kunci."}
          </p>
        </div>

        {!isStoryMentionKind && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={() =>
                setRuleFormData({
                  ...ruleFormData,
                  triggerCommentType: "ALL",
                })
              }
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                ruleFormData.triggerCommentType === "ALL"
                  ? "border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/20"
                  : "border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:border-gray-300 dark:hover:border-white/20"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  {isStoryKind ? "Semua Balasan Story" : "Semua Pesan DM"}
                </span>
                <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                  Natural
                </span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                {isStoryKind
                  ? 'Cocok untuk Story promosi yang mengundang balasan bebas seperti "mau kak", "boleh", "caranya?".'
                  : 'Cocok untuk DM organik seperti "mau kak", "gimana caranya?", "halo".'}
              </p>
            </button>

            <button
              type="button"
              onClick={() =>
                setRuleFormData({
                  ...ruleFormData,
                  triggerCommentType: "KEYWORDS",
                })
              }
              className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                ruleFormData.triggerCommentType === "KEYWORDS"
                  ? "border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/20"
                  : "border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:border-gray-300 dark:hover:border-white/20"
              }`}
            >
              <div className="flex items-center justify-between gap-2 mb-1">
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  Kata Kunci Tertentu
                </span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                {isStoryKind
                  ? "AI hanya aktif jika balasan Story mengandung kata kunci tertentu (komen lain tidak bocor ke AI CS DM)."
                  : "AI hanya aktif jika pesan pertama mengandung kata tertentu."}
              </p>
            </button>
          </div>
        )}

        {!isStoryMentionKind && ruleFormData.triggerCommentType === "KEYWORDS" && (
          <div className="p-3.5 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/50 dark:bg-white/[0.02] space-y-3 animate-in fade-in duration-150">
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Aturan Cocok
                </label>
                <select
                  value={ruleFormData.keywordRule || "Contains"}
                  onChange={(e) =>
                    setRuleFormData({
                      ...ruleFormData,
                      keywordRule: e.target.value,
                    })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white font-medium focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                >
                  <option value="Contains">Contains</option>
                  <option value="Match">Match</option>
                  <option value="Starts with">Starts with</option>
                </select>
              </div>
              <div className="sm:col-span-2 space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Kata Kunci Awal <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  value={ruleFormData.keywords || ""}
                  onChange={(e) =>
                    setRuleFormData({
                      ...ruleFormData,
                      keywords: e.target.value,
                    })
                  }
                  placeholder="mau, info, harga, magic voice, cara"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 font-medium"
                />
              </div>
            </div>
            {!ruleFormData.keywords?.trim() && (
              <p className="text-[11px] text-rose-500 font-medium">
                Masukkan minimal 1 kata kunci (pisahkan dengan koma)
              </p>
            )}
          </div>
        )}

        {/* Sakelar ON/OFF Fallback Balasan Story Tanpa Aturan (Khusus AI CS DM) */}
        {!isStoryKind && (
          <div className="p-3.5 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/60 dark:bg-white/[0.02] flex items-start justify-between gap-3">
            <div className="space-y-1">
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  Fallback Balasan Story Tanpa Aturan
                </span>
                <span
                  className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase tracking-wider ${
                    aiConfig.allowStoryFallback
                      ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                      : "bg-gray-200 dark:bg-white/10 text-gray-600 dark:text-gray-400"
                  }`}
                >
                  {aiConfig.allowStoryFallback ? "ON" : "OFF"}
                </span>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                {aiConfig.allowStoryFallback
                  ? "Aktif: jika kamu upload IG Story tanpa memasang Aturan Story aktif, balasan teks di Story tersebut otomatis dilayani AI CS DM ini. Jika ada Aturan Story aktif, tetap diproses khusus oleh Story tersebut."
                  : "Nonaktif: AI CS DM ini hanya melayani DM langsung. Balasan pada IG Story yang tidak punya Aturan Story akan diabaikan agar Story harian tidak ikut dibalas AI."}
              </p>
            </div>
            <div className="pt-0.5 shrink-0">
              <Switch
                size="sm"
                checked={Boolean(aiConfig.allowStoryFallback)}
                onChange={(nextVal) =>
                  updateAiConfig({ allowStoryFallback: nextVal })
                }
              />
            </div>
          </div>
        )}
      </div>

      {/* SECTION B: PENGETAHUAN PRODUK & LINK CLOSING */}
      <div className="space-y-3.5 pt-4 border-t border-gray-200 dark:border-[#2C3246]">
        <div className="flex items-center gap-2">
          <Link2 className="w-4 h-4 text-violet-500 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              2. Info Produk &amp; Link Closing
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              AI hanya menggunakan fakta di bawah ini agar tidak mengarang harga atau fitur.
            </p>
          </div>
        </div>

        <div className="space-y-3">
          {/* Konteks Isi Story (Khusus Aturan Story AI CS) */}
          {isStoryKind && (
            <div className="p-3.5 rounded-xl border border-pink-500/25 bg-pink-500/[0.04] dark:bg-pink-500/[0.06] space-y-1.5">
              <label className="flex items-center gap-1.5 text-xs font-bold text-gray-900 dark:text-white">
                <Sparkles className="w-3.5 h-3.5 text-pink-500 shrink-0" />
                <span>
                  {isStoryMentionKind
                    ? "Konteks / Tujuan Balasan Story Mention (Opsional)"
                    : "Konteks Isi Story Ini (Opsional, Sangat Disarankan)"}
                </span>
              </label>
              <textarea
                rows={3}
                value={aiConfig.storyContext}
                onChange={(e) => updateAiConfig({ storyContext: e.target.value })}
                placeholder={
                  isStoryMentionKind
                    ? "Contoh: Ucapkan terima kasih hangat sudah mention akun ini di Story, apresiasi kontennya, lalu tanya santai apakah sedang belajar ngonten faceless juga."
                    : 'Contoh: Di Story ini aku share bukti hasil jualan produk digital faceless & tanya "siapa yang mau rahasia strateginya? komen di story ini". Jawab langsung nyambung ke isi Story ini ya!'
                }
                className="w-full px-3.5 py-2.5 rounded-xl border border-pink-200 dark:border-pink-500/25 bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-pink-500/20 resize-y"
              />
              <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-snug">
                AI tidak bisa melihat visual gambar/video Story secara langsung — tulis 1–2 kalimat ringkas tentang Story ini agar balasan AI CS langsung 100% nyambung.
              </p>
            </div>
          )}
          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
              Nama Produk / Penawaran <span className="text-rose-500">*</span>
            </label>
            <input
              type="text"
              value={aiConfig.productName}
              onChange={(e) => updateAiConfig({ productName: e.target.value })}
              placeholder="Contoh: Magic Voice / Ruang Ngonten Paket Lengkap"
              className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs sm:text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 font-medium"
            />
          </div>

          <div className="space-y-1">
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
              Manfaat &amp; Solusi Utama
            </label>
            <textarea
              rows={2}
              value={aiConfig.productSolution}
              onChange={(e) => updateAiConfig({ productSolution: e.target.value })}
              placeholder="Jelaskan masalah apa yang diselesaikan produk ini secara singkat..."
              className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                Info Harga / Paket
              </label>
              <textarea
                rows={2}
                value={aiConfig.productPriceInfo}
                onChange={(e) => updateAiConfig({ productPriceInfo: e.target.value })}
                placeholder="Contoh: Rp 149.000 sekali bayar (lifetime), tanpa biaya bulanan..."
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                FAQ / Pertanyaan Umum
              </label>
              <textarea
                rows={3}
                value={aiConfig.productFaq}
                onChange={(e) => updateAiConfig({ productFaq: e.target.value })}
                placeholder="Contoh: Bisa lewat HP, ada video tutorial, cocok untuk pemula..."
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
              />
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                Batasan / Yang TIDAK Termasuk
              </label>
              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border border-emerald-500/25">
                Anti-Halusinasi
              </span>
            </div>
            <textarea
              rows={2}
              value={aiConfig.productBoundaries}
              onChange={(e) => updateAiConfig({ productBoundaries: e.target.value })}
              placeholder="Contoh: Tidak ada cicilan, tidak ada refund (produk digital), tidak ada grup Telegram (bimbingan lewat WA 1-on-1), tidak menjanjikan hasil instan..."
              className="w-full px-3.5 py-2 rounded-xl border border-emerald-200/80 dark:border-emerald-500/25 bg-emerald-50/20 dark:bg-emerald-950/10 text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-emerald-500/25 resize-y"
            />
            <p className="text-[10.5px] text-gray-500 dark:text-gray-400 leading-snug">
              Hal di luar data produk atau kendala bayar/komplain akan otomatis dieskalasi ke Admin (AI berhenti &amp; tidak menebak).
            </p>
          </div>

          {/* Format Kirim Link Closing (Solusi tombol tidak tampil di sebagian IG Lite / IG lama) */}
          <div className="space-y-1.5 pt-1">
            <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
              Format Kirim Link Closing
            </label>
            <div className="grid grid-cols-1 gap-2">
              {AI_CS_LINK_FORMAT_OPTIONS.map((opt) => {
                const selected = aiConfig.linkDeliveryFormat === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => updateAiConfig({ linkDeliveryFormat: opt.value })}
                    className={`p-2.5 px-3 rounded-xl border text-left transition-all cursor-pointer flex items-start justify-between gap-2.5 ${
                      selected
                        ? "border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/20"
                        : "border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:border-gray-300 dark:hover:border-white/20"
                    }`}
                  >
                    <div className="space-y-0.5">
                      <div className="flex items-center gap-1.5 flex-wrap">
                        <span className="text-xs font-bold text-gray-900 dark:text-white">
                          {opt.label}
                        </span>
                        <span
                          className={`text-[9px] font-bold px-1.5 py-0.5 rounded ${
                            opt.value === "TEXT_LINK"
                              ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                              : opt.value === "BUTTON_AND_TEXT"
                              ? "bg-violet-500/15 text-violet-600 dark:text-violet-300"
                              : "bg-gray-200/80 dark:bg-white/10 text-gray-600 dark:text-gray-300"
                          }`}
                        >
                          {opt.badge}
                        </span>
                      </div>
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                        {opt.hint}
                      </p>
                    </div>
                    <div
                      className={`w-3.5 h-3.5 rounded-full border shrink-0 mt-0.5 flex items-center justify-center ${
                        selected
                          ? "border-violet-500 bg-violet-500"
                          : "border-gray-300 dark:border-gray-600"
                      }`}
                    >
                      {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className={`grid grid-cols-1 ${
              aiConfig.linkDeliveryFormat === "TEXT_LINK" ? "" : "sm:grid-cols-3"
            } gap-3`}
          >
            <div
              className={`${
                aiConfig.linkDeliveryFormat === "TEXT_LINK" ? "" : "sm:col-span-2"
              } space-y-1`}
            >
              <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                Link Produk / Checkout <span className="text-rose-500">*</span>
              </label>
              <input
                type="url"
                value={aiConfig.productUrl}
                onChange={(e) => updateAiConfig({ productUrl: e.target.value })}
                placeholder="https://lynk.id/..."
                className="w-full px-3.5 py-2.5 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 font-medium"
              />
            </div>

            {aiConfig.linkDeliveryFormat !== "TEXT_LINK" && (
              <div className="space-y-1">
                <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                  Label Tombol
                </label>
                <input
                  type="text"
                  maxLength={20}
                  value={aiConfig.buttonLabel}
                  onChange={(e) => updateAiConfig({ buttonLabel: e.target.value })}
                  placeholder="Lihat Detail & Akses"
                  className="w-full px-3 py-2.5 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 font-medium"
                />
                <p className="text-[10px] text-gray-400 text-right">
                  {aiConfig.buttonLabel.length}/20
                </p>
              </div>
            )}
          </div>

          <div className="p-3 rounded-xl border border-gray-200/80 dark:border-[#2C3246] bg-gray-50/40 dark:bg-white/[0.02] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">
                Lacak Klik Link (CTR Analytics)
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Hitung jumlah klik &amp; rasio CTR di Dashboard. Matikan jika ingin menampilkan URL asli yang lebih pendek di balon teks.
              </p>
            </div>
            <Switch
              size="sm"
              checked={aiConfig.enableLinkTracking}
              onChange={(val) => updateAiConfig({ enableLinkTracking: val })}
            />
          </div>
        </div>
      </div>

      {/* SECTION C: GAYA OBROLAN & STRATEGI FUNNEL */}
      <div className="space-y-3.5 pt-4 border-t border-gray-200 dark:border-[#2C3246]">
        <div className="flex items-center gap-2">
          <MessageSquareText className="w-4 h-4 text-orange-500 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              3. Gaya Ngobrol &amp; Funnel AI
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Sesuaikan persona agar terasa persis seperti gaya chat kamu sendiri.
            </p>
          </div>
        </div>

        {/* Tone Options */}
        <div className="space-y-2">
          <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
            Gaya Bahasa
          </label>
          <div className="space-y-2">
            {AI_CS_TONE_OPTIONS.map((opt) => {
              const selected = aiConfig.toneStyle === opt.value;
              return (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => updateAiConfig({ toneStyle: opt.value })}
                  className={`w-full p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    selected
                      ? "border-orange-500 bg-orange-500/10 ring-1 ring-orange-500/20"
                      : "border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:border-gray-300 dark:hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-bold text-gray-900 dark:text-white">
                      {opt.label}
                    </span>
                    <div
                      className={`w-3.5 h-3.5 rounded-full border flex items-center justify-center ${
                        selected
                          ? "border-orange-500 bg-orange-500"
                          : "border-gray-300 dark:border-gray-600"
                      }`}
                    >
                      {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                    </div>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1 italic">
                    &ldquo;{opt.sample}&rdquo;
                  </p>
                </button>
              );
            })}
          </div>
        </div>

        {/* Fast-Track Toggle */}
        <div className="p-3 rounded-xl border border-gray-200/80 dark:border-[#2C3246] bg-gray-50/40 dark:bg-white/[0.02] flex items-center justify-between gap-3">
          <div className="flex items-start gap-2">
            <Zap className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">
                Fast-Track Link untuk Pembeli Siap Beli
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Jika user eksplisit minta link (&ldquo;langsung kirim linknya kak&rdquo;), AI boleh langsung kirim tombol akses tanpa muter-muter.
              </p>
            </div>
          </div>
          <Switch
            size="sm"
            checked={aiConfig.allowFastTrackLink}
            onChange={(val) => updateAiConfig({ allowFastTrackLink: val })}
          />
        </div>

        {/* Collapsible Funnel Script Customization */}
        <div className="rounded-xl border border-gray-200 dark:border-[#2C3246] overflow-hidden">
          <button
            type="button"
            onClick={() => setShowAdvancedFunnel((prev) => !prev)}
            className="w-full px-3.5 py-2.5 bg-gray-50/70 dark:bg-white/[0.02] flex items-center justify-between text-xs font-bold text-gray-800 dark:text-gray-200 hover:bg-gray-100/70 dark:hover:bg-white/5 transition-colors cursor-pointer"
          >
            <span>Kustomisasi Contoh Pertanyaan &amp; Instruksi Khusus (Opsional)</span>
            <ChevronDown
              className={`w-4 h-4 text-gray-400 transition-transform ${
                showAdvancedFunnel ? "rotate-180" : ""
              }`}
            />
          </button>

          {showAdvancedFunnel && (
            <div className="p-3.5 space-y-3.5 bg-white dark:bg-[#141B31] border-t border-gray-200 dark:border-[#2C3246] animate-in fade-in duration-150">
              {/* Tips Anti-Spam & Variasi Spintax (Seragam dengan DM Komentar) */}
              <div className="p-3.5 rounded-xl border border-blue-300/80 dark:border-blue-500/30 bg-blue-50/40 dark:bg-blue-950/20 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="text-xs font-bold text-gray-900 dark:text-white">
                      Tips
                    </p>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400">
                      Tips bermanfaat agar variasi pertanyaan &amp; balasan AI makin natural serta aman dari spam
                    </p>
                  </div>
                  <Info className="w-4 h-4 text-blue-500 shrink-0 mt-0.5" />
                </div>

                <ol className="list-decimal pl-4 space-y-1 text-[11px] text-gray-700 dark:text-gray-300 leading-relaxed">
                  <li>
                    Panggil nama audiens secara dinamis dengan{" "}
                    <code className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {"{first_name}"}
                    </code>{" "}
                    atau{" "}
                    <code className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {"@{username}"}
                    </code>{" "}
                    agar obrolan terasa personal.
                  </li>
                  <li>
                    Gunakan format{" "}
                    <code className="font-mono font-bold text-blue-600 dark:text-blue-400">
                      {"{opsi1|opsi2|opsi3}"}
                    </code>{" "}
                    di kolom Step 1–3 untuk membuat variasi sapaan &amp; pertanyaan acak agar setiap orang menerima kalimat berbeda dan akun aman dari deteksi bot.
                  </li>
                </ol>

                <div className="space-y-1 pt-0.5">
                  <p className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                    Contoh format:
                  </p>
                  <div className="p-2.5 rounded-lg border border-blue-200/80 dark:border-blue-500/20 bg-white/90 dark:bg-[#0A1128] font-mono text-[10.5px] leading-relaxed text-gray-700 dark:text-gray-200">
                    {"{Halo|Hai|Assalamualaikum} {first_name}! {Sekarang sudah mulai bikin konten atau baru mau mulai dari nol|Biasanya kendala terbesar di bingung mulai atau malu tampil wajah} {kak|ya}?"}
                  </div>
                </div>
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Step 1 — Contoh Pertanyaan Santai (1 per baris, dukung {"{opsi1|opsi2}"})
                </label>
                <textarea
                  rows={3}
                  value={aiConfig.step1Questions}
                  onChange={(e) => updateAiConfig({ step1Questions: e.target.value })}
                  placeholder="{Halo|Hai} {first_name}, lagi bikin konten apa sekarang?"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/50 dark:bg-[#0A1128] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Step 2 — Contoh Validasi Empatik (dukung {"{opsi1|opsi2}"})
                </label>
                <textarea
                  rows={2}
                  value={aiConfig.step2ValidationExample}
                  onChange={(e) =>
                    updateAiConfig({ step2ValidationExample: e.target.value })
                  }
                  placeholder="{Relate banget sih|Wajar banget kok} {first_name}, banyak kreator pemula juga ngerasain hal yang sama."
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/50 dark:bg-[#0A1128] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Step 3 — Contoh Tawaran Halus / Soft CTA (dukung {"{opsi1|opsi2}"})
                </label>
                <textarea
                  rows={2}
                  value={aiConfig.step3SoftOfferExample}
                  onChange={(e) =>
                    updateAiConfig({ step3SoftOfferExample: e.target.value })
                  }
                  placeholder="{Kalau mau lihat detailnya dulu|Kalau penasaran alurnya}, {mau aku kirim linknya|boleh aku share aksesnya} {kak|ya}?"
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/50 dark:bg-[#0A1128] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Instruksi Tambahan Pemilik Akun (Opsional)
                </label>
                <textarea
                  rows={3}
                  value={aiConfig.extraInstructions}
                  onChange={(e) => updateAiConfig({ extraInstructions: e.target.value })}
                  placeholder="Contoh: Jangan sebut diskon kadaluarsa, selalu ingatkan untuk centang Add-On saat checkout..."
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/50 dark:bg-[#0A1128] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
                />
              </div>
            </div>
          )}
        </div>
      </div>

      {/* SECTION D: MODEL AI CEPAT (GROQ) & PROTEKSI ANTI-SPAM */}
      <div className="space-y-3.5 pt-4 border-t border-gray-200 dark:border-[#2C3246]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-500 shrink-0" />
          <div>
            <h3 className="text-sm font-bold text-gray-900 dark:text-white">
              4. Model Cepat &amp; Proteksi Anti-Banned
            </h3>
            <p className="text-xs text-gray-500 dark:text-gray-400">
              Jeda balas acak + penggabungan chat beruntun + auto-jeda saat kamu balas manual.
            </p>
          </div>
        </div>

        {/* Model Selector (Groq Fast Models) */}
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200">
            <Cpu className="w-3.5 h-3.5 text-violet-500" />
            <span>Model AI Cepat (Groq)</span>
          </label>
          <div className="grid grid-cols-1 gap-2">
            {AI_CS_MODEL_OPTIONS.map((m) => {
              const selected = aiConfig.model === m.id;
              return (
                <button
                  key={m.id}
                  type="button"
                  onClick={() => updateAiConfig({ model: m.id })}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    selected
                      ? "border-violet-500 bg-violet-500/10 ring-1 ring-violet-500/20"
                      : "border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:border-gray-300 dark:hover:border-white/20"
                  }`}
                >
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <Bot className="w-3.5 h-3.5 text-violet-500 shrink-0" />
                      <span className="text-xs font-bold text-gray-900 dark:text-white">
                        {m.label}
                      </span>
                    </div>
                    <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-violet-500/15 text-violet-600 dark:text-violet-300">
                      {m.badge}
                    </span>
                  </div>
                  <p className="text-[11px] text-gray-500 dark:text-gray-400 mt-1">
                    {m.description}
                  </p>
                </button>
              );
            })}
          </div>
          <p className="text-[10px] text-gray-400">
            Skema Hybrid: Otomatis memakai API Key Groq pribadi kamu di Pengaturan jika tersedia, atau API Key Groq sistem jika kosong.
          </p>
        </div>

        {/* Randomized Delay Selector */}
        <div className="space-y-1.5">
          <label className="flex items-center gap-1.5 text-xs font-bold text-gray-800 dark:text-gray-200">
            <Clock className="w-3.5 h-3.5 text-emerald-500" />
            <span>Jeda Balas Acak (Anti-Spam DM)</span>
          </label>
          <div className="grid grid-cols-1 gap-2">
            {AI_CS_DELAY_OPTIONS.map((d) => {
              const selected = aiConfig.delayRange === d.value;
              return (
                <button
                  key={d.value}
                  type="button"
                  onClick={() => updateAiConfig({ delayRange: d.value })}
                  className={`p-2.5 px-3 rounded-xl border text-left transition-all cursor-pointer flex items-center justify-between gap-2 ${
                    selected
                      ? "border-emerald-500 bg-emerald-500/10 ring-1 ring-emerald-500/20"
                      : "border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:border-gray-300 dark:hover:border-white/20"
                  }`}
                >
                  <div>
                    <span className="block text-xs font-bold text-gray-900 dark:text-white">
                      {d.label}
                    </span>
                    <span className="block text-[11px] text-gray-500 dark:text-gray-400">
                      {d.hint}
                    </span>
                  </div>
                  <div
                    className={`w-3.5 h-3.5 rounded-full border shrink-0 flex items-center justify-center ${
                      selected
                        ? "border-emerald-500 bg-emerald-500"
                        : "border-gray-300 dark:border-gray-600"
                    }`}
                  >
                    {selected && <div className="w-1.5 h-1.5 rounded-full bg-white" />}
                  </div>
                </button>
              );
            })}
          </div>
        </div>

        {/* Human Takeover + 24h Reply Limit */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/40 dark:bg-white/[0.02] space-y-1.5">
            <label className="flex items-center gap-1.5 text-[11px] font-bold text-gray-800 dark:text-gray-200">
              <UserCheck className="w-3.5 h-3.5 text-blue-500" />
              <span>Jeda Auto Human Takeover</span>
            </label>
            <select
              value={aiConfig.humanTakeoverHours}
              onChange={(e) =>
                updateAiConfig({
                  humanTakeoverHours: Number(e.target.value) as 6 | 12 | 24,
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            >
              <option value={6}>6 Jam</option>
              <option value={12}>12 Jam (Rekomendasi)</option>
              <option value={24}>24 Jam</option>
            </select>
            <p className="text-[10px] text-gray-400 leading-snug">
              AI otomatis diam jika kamu membalas manual dari IG atau saat eskalasi kendala bayar/komplain ke Admin.
            </p>
          </div>

          <div className="p-3 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/40 dark:bg-white/[0.02] space-y-1.5">
            <label className="block text-[11px] font-bold text-gray-800 dark:text-gray-200">
              Batas Balasan AI / 24 Jam
            </label>
            <input
              type="number"
              min={3}
              max={30}
              value={aiConfig.maxRepliesPer24h}
              onChange={(e) =>
                updateAiConfig({
                  maxRepliesPer24h: Math.max(
                    3,
                    Math.min(30, Number(e.target.value) || 12)
                  ),
                })
              }
              className="w-full px-3 py-2 rounded-lg border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs font-semibold text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
            />
            <p className="text-[10px] text-gray-400 leading-snug">
              Batas aman per akun pengirim dalam 24 jam (standar: 12).
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
