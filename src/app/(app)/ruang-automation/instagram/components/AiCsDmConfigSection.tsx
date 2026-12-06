"use client";

import React, { useState } from "react";
import {
  Bot,
  ChevronDown,
  Clock,
  Cpu,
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
}

export function AiCsDmConfigSection({
  ruleFormData,
  setRuleFormData,
}: AiCsDmConfigSectionProps) {
  const [showAdvancedFunnel, setShowAdvancedFunnel] = useState(false);

  const aiConfig: AiCsConfig = normalizeAiCsConfig(ruleFormData.aiCsConfig);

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
          AI tidak langsung spam link di awal. AI akan mengajak ngobrol santai, memvalidasi kendala audiens, merekomendasikan produk, lalu mengirim tombol akses setelah mereka setuju.
        </p>
      </div>

      {/* SECTION A: PEMICU DM AWAL */}
      <div className="space-y-3 pt-2 border-t border-gray-200 dark:border-[#2C3246]">
        <div>
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            1. Pemicu Percakapan DM
          </h3>
          <p className="text-xs text-gray-500 dark:text-gray-400">
            Tentukan DM masuk seperti apa yang akan mulai dilayani AI CS. Balasan lanjutan user akan otomatis nyambung tanpa perlu ulang kata kunci.
          </p>
        </div>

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
                Semua Pesan DM
              </span>
              <span className="text-[9px] font-bold px-1.5 py-0.5 rounded bg-emerald-500/15 text-emerald-600 dark:text-emerald-400">
                Natural
              </span>
            </div>
            <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
              Cocok untuk DM organik seperti &ldquo;mau kak&rdquo;, &ldquo;gimana caranya?&rdquo;, &ldquo;halo&rdquo;.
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
              AI hanya aktif jika pesan pertama mengandung kata tertentu.
            </p>
          </button>
        </div>

        {ruleFormData.triggerCommentType === "KEYWORDS" && (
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
                rows={2}
                value={aiConfig.productFaq}
                onChange={(e) => updateAiConfig({ productFaq: e.target.value })}
                placeholder="Contoh: Bisa lewat HP, ada video tutorial, cocok untuk pemula..."
                className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="sm:col-span-2 space-y-1">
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
          </div>

          <div className="p-3 rounded-xl border border-gray-200/80 dark:border-[#2C3246] bg-gray-50/40 dark:bg-white/[0.02] flex items-center justify-between gap-3">
            <div>
              <p className="text-xs font-bold text-gray-900 dark:text-white">
                Lacak Klik Link (CTR Analytics)
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400">
                Hitung jumlah klik &amp; rasio CTR pada tombol akses yang dikirim AI CS.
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
            <div className="p-3.5 space-y-3 bg-white dark:bg-[#141B31] border-t border-gray-200 dark:border-[#2C3246] animate-in fade-in duration-150">
              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Step 1 — Contoh Pertanyaan Santai (1 per baris)
                </label>
                <textarea
                  rows={2}
                  value={aiConfig.step1Questions}
                  onChange={(e) => updateAiConfig({ step1Questions: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/50 dark:bg-[#0A1128] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/20 resize-y"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Step 2 — Contoh Validasi Empatik
                </label>
                <input
                  type="text"
                  value={aiConfig.step2ValidationExample}
                  onChange={(e) =>
                    updateAiConfig({ step2ValidationExample: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/50 dark:bg-[#0A1128] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Step 3 — Contoh Tawaran Halus (Soft CTA)
                </label>
                <input
                  type="text"
                  value={aiConfig.step3SoftOfferExample}
                  onChange={(e) =>
                    updateAiConfig({ step3SoftOfferExample: e.target.value })
                  }
                  className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/50 dark:bg-[#0A1128] text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-violet-500/20"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-bold text-gray-700 dark:text-gray-300">
                  Instruksi Tambahan Pemilik Akun (Opsional)
                </label>
                <textarea
                  rows={2}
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
              AI otomatis diam jika kamu membalas DM manual dari aplikasi IG.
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
