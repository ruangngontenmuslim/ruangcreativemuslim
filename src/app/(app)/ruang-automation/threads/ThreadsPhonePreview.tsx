"use client";

import React from "react";
import {
  ArrowLeft,
  Bot,
  Heart,
  Loader2,
  MessageCircle,
  RefreshCw,
  Save,
  Send,
  Sparkles,
  Wifi,
  Zap,
} from "lucide-react";
import { ThreadsIcon } from "../components/AutomationIcons";

export interface ThreadsAgentInfo {
  id: string;
  name?: string | null;
  username?: string | null;
  boundUsername?: string | null;
  profilePicUrl?: string | null;
}

export interface ThreadsPostItem {
  id: string;
  mediaType: string;
  text: string;
  timestamp: string;
  dateFormatted: string;
  permalink?: string;
  shortcode?: string;
  mediaUrl?: string | null;
  thumbnailUrl?: string | null;
}

export interface ThreadsRuleFormState {
  id: string;
  name: string;
  triggerType: string;
  specificPostId: string;
  specificPostText: string;
  mode: string;
  keywords: string;
  keywordMatchStyle: string;
  replyTemplatesText: string;
  replyCtaUrl: string;
  aiEnabled: boolean;
  aiPersona: string;
  aiProductContext: string;
  aiCtaLink: string;
  aiTone: string;
  aiModel: string;
  replyToLevel: string;
  maxRepliesPerUser: number;
  isActive: boolean;
}

export interface ThreadsSimResult {
  replyMode: string;
  replyText: string;
  reason: string;
  modelUsed?: string;
}

interface ThreadsPhonePreviewProps {
  ruleForm: ThreadsRuleFormState;
  isPending: boolean;
  activeAgent: ThreadsAgentInfo | null;
  selectedPost: ThreadsPostItem | null;
  simInput: string;
  setSimInput: (val: string) => void;
  simLoading: boolean;
  simResult: ThreadsSimResult | null;
  onRunSimulation: (overrideText?: string) => void;
  onClose: () => void;
  onSaveRule: (e: React.FormEvent) => void;
}

function resolveDeterministicPreview(template: string, responderUsername = "budi_threads"): string {
  if (!template) return "";
  return template
    .replace(/@\{username\}/g, `@${responderUsername}`)
    .replace(/\{username\}/g, responderUsername)
    .replace(/\{([^{}]+)\}/g, (_, choices) => choices.split("|")[0] || "");
}

export function ThreadsPhonePreview({
  ruleForm,
  isPending,
  activeAgent,
  selectedPost,
  simInput,
  setSimInput,
  simLoading,
  simResult,
  onRunSimulation,
  onClose,
  onSaveRule,
}: ThreadsPhonePreviewProps) {
  const previewUsername =
    activeAgent?.username ||
    activeAgent?.boundUsername ||
    activeAgent?.name?.replace(/^Agen\s*@?/i, "") ||
    "ruangcreativemuslim";
  const previewAvatarUrl =
    activeAgent?.profilePicUrl || "/images/instagram/rcm-avatar.png";

  const keywordList = ruleForm.keywords
    .split(",")
    .map((k) => k.trim())
    .filter(Boolean);
  const firstKeyword = keywordList[0] || "mau";

  const templates = ruleForm.replyTemplatesText
    .split("\n")
    .map((t) => t.trim())
    .filter(Boolean);

  const fallbackReplyPreview = (() => {
    if (ruleForm.mode === "AI_ONLY") {
      return `Halo @budi_threads! Siap bantu jawab pertanyaan kamu soal materi ini sesuai info di utas. Cek juga detail lengkapnya di link ya 😊`;
    }
    const baseTemplate =
      templates[0] || "@budi_threads Halo kak, detail infonya bisa cek langsung di sini ya!";
    const resolved = resolveDeterministicPreview(baseTemplate, "budi_threads");
    return ruleForm.replyCtaUrl?.trim()
      ? `${resolved}\n${ruleForm.replyCtaUrl.trim()}`
      : resolved;
  })();

  const displayedReplyText = simResult?.replyText || fallbackReplyPreview;
  const displayedReplyMode =
    simResult?.replyMode ||
    (ruleForm.mode === "AI_ONLY"
      ? "AI"
      : ruleForm.mode === "HYBRID"
      ? "PREVIEW TEMPLATE"
      : "KEYWORD");

  const activePostMedia = selectedPost?.thumbnailUrl || selectedPost?.mediaUrl || null;
  const activePostText =
    ruleForm.triggerType === "SPECIFIC_POST"
      ? selectedPost?.text ||
        ruleForm.specificPostText ||
        "Pilih salah satu postingan utas Anda di sebelah kiri untuk melihat pratinjau langsung di layar Threads ini."
      : selectedPost?.text ||
        "Contoh postingan utas Threads Anda. Komentar apa pun dari audiens pada semua utas akan dipantau & dibalas otomatis 24/7.";

  const quickPresets = [
    { label: firstKeyword, text: `${firstKeyword} kak!` },
    { label: "Tanya AI", text: "Kak ini cocok untuk pemula yang baru mulai dari nol?" },
  ];

  return (
    <div className="lg:col-span-7 xl:col-span-7 bg-gray-50/70 dark:bg-black/30 p-5 md:p-6 flex flex-col justify-between overflow-y-auto">
      {/* Header Pratinjau + Tombol Aksi Utama (1:1 InstagramPhonePreview) */}
      <div className="flex items-center justify-between pb-4 border-b border-gray-200/60 dark:border-white/5 gap-3">
        <div className="flex items-center gap-2 flex-wrap">
          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
            Pratinjau & Simulator Threads
          </h3>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-bold flex items-center gap-1 ${
              simResult?.replyMode === "AI" || ruleForm.mode === "AI_ONLY"
                ? "bg-violet-500/15 text-violet-600 dark:text-violet-400"
                : "bg-orange-500/15 text-orange-600 dark:text-orange-400"
            }`}
          >
            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
            {simResult ? `Simulasi: ${simResult.replyMode}` : "Interaktif Live"}
          </span>
        </div>

        <div className="hidden lg:flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1.5 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white hover:bg-gray-50 dark:bg-[#141B31] dark:hover:bg-[#1f2947] text-xs font-bold text-gray-700 dark:text-gray-200 transition-colors cursor-pointer"
          >
            Batal
          </button>
          <button
            type="button"
            onClick={(e) => onSaveRule(e)}
            disabled={isPending || !ruleForm.name.trim()}
            className="flex items-center gap-1.5 px-4 py-1.5 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white text-xs font-bold shadow-sm shadow-orange-500/20 transition-all hover:scale-[1.01] active:scale-[0.99] disabled:opacity-50 cursor-pointer"
          >
            {isPending ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Menyimpan...</span>
              </>
            ) : (
              <>
                <Save className="w-3.5 h-3.5" />
                <span>{ruleForm.id ? "Simpan Perubahan" : "Buat Otomasi"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Quick Simulator Presets */}
      <div className="flex items-center justify-center gap-1.5 pt-2.5 pb-1 flex-wrap">
        <span className="text-[10px] font-semibold text-gray-400 mr-0.5">Uji cepat:</span>
        {quickPresets.map((preset) => (
          <button
            key={preset.label}
            type="button"
            onClick={() => {
              setSimInput(preset.text);
              onRunSimulation(preset.text);
            }}
            disabled={simLoading}
            className="px-2.5 py-1 rounded-lg bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] hover:border-orange-400 text-[11px] font-semibold text-gray-700 dark:text-gray-200 transition-colors cursor-pointer shadow-2xs"
          >
            &ldquo;{preset.label}&rdquo;
          </button>
        ))}
      </div>

      {/* iPhone 16 Pro Mockup Chassis (1:1 InstagramPhonePreview) */}
      <div className="w-full flex items-center justify-center overflow-hidden my-auto py-2">
        <div className="w-[292px] sm:w-[304px] h-[590px] rounded-[52px] p-[6px] mx-auto bg-gradient-to-b from-[#38383e] via-[#1c1c1f] to-[#121214] ring-1 ring-white/20 shadow-2xl relative select-none flex flex-col shrink-0">
          {/* Hardware Buttons */}
          <div className="w-[3px] h-3.5 bg-gray-600 rounded-l absolute -left-[3px] top-24" />
          <div className="w-[3px] h-8 bg-gray-600 rounded-l absolute -left-[3px] top-32" />
          <div className="w-[3px] h-8 bg-gray-600 rounded-l absolute -left-[3px] top-42" />
          <div className="w-[3px] h-12 bg-gray-600 rounded-r absolute -right-[3px] top-32" />

          {/* Screen Inner Container */}
          <div className="w-full h-full bg-white dark:bg-[#101010] rounded-[46px] overflow-hidden flex flex-col relative border border-black/80 text-gray-900 dark:text-white">
            {/* Dynamic Island */}
            <div className="w-24 h-6 top-2.5 bg-black rounded-full mx-auto absolute left-1/2 -translate-x-1/2 z-30 flex items-center justify-end pr-2 shadow-md">
              <div className="w-2 h-2 rounded-full bg-[#18181b] ring-1 ring-white/10" />
            </div>

            {/* Status Bar */}
            <div className="flex items-center justify-between px-5 pt-3 pb-1 text-[11px] font-semibold text-gray-900 dark:text-white shrink-0 z-20">
              <span>10:03</span>
              <div className="flex items-center gap-1.5 text-gray-900 dark:text-white">
                <Wifi className="w-3.5 h-3.5" />
                <div className="w-4 h-2.5 border border-current rounded-xs p-0.5 flex items-center relative">
                  <div className="w-full h-full bg-current rounded-2xs" />
                </div>
              </div>
            </div>

            {/* Threads App Top Header */}
            <div className="flex items-center justify-between px-4 py-2 border-b border-gray-100 dark:border-white/10 shrink-0">
              <ArrowLeft className="w-4 h-4 text-gray-800 dark:text-gray-200" />
              <div className="flex items-center gap-1.5">
                <ThreadsIcon className="w-4 h-4 text-gray-900 dark:text-white" />
                <span className="text-xs font-bold tracking-tight">Utas</span>
              </div>
              <span className="text-[10px] font-semibold text-gray-400 truncate max-w-[74px]">
                @{previewUsername}
              </span>
            </div>

            {/* Scrollable Threads Conversation View */}
            <div className="flex-1 overflow-y-auto px-3.5 py-3 space-y-2.5 text-xs custom-scrollbar">
              {/* 1. Root Thread Post */}
              <div className="flex gap-2.5">
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-8 h-8 rounded-full overflow-hidden border border-gray-200 dark:border-white/15 bg-gray-100">
                    <img
                      src={previewAvatarUrl}
                      alt={previewUsername}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          "/images/instagram/rcm-avatar.png";
                      }}
                    />
                  </div>
                  <div className="w-[1.5px] flex-1 bg-gray-200 dark:bg-white/15 mt-1.5 min-h-[16px]" />
                </div>

                <div className="flex-1 min-w-0 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-gray-900 dark:text-white truncate">
                      {previewUsername}
                    </span>
                    <span className="text-[10px] text-gray-400 shrink-0">
                      {selectedPost?.dateFormatted || "Baru saja"}
                    </span>
                  </div>

                  <p className="text-[11.5px] leading-relaxed text-gray-800 dark:text-gray-200 mt-0.5 whitespace-pre-wrap break-words line-clamp-4">
                    {activePostText}
                  </p>

                  {activePostMedia && (
                    <div className="mt-2 rounded-xl overflow-hidden border border-gray-200 dark:border-white/10 max-h-36 bg-gray-100 dark:bg-white/5">
                      <img
                        src={activePostMedia}
                        alt="Media utas"
                        referrerPolicy="no-referrer"
                        className="w-full h-36 object-cover"
                      />
                    </div>
                  )}

                  <div className="flex items-center gap-4 mt-2.5 text-gray-500 dark:text-gray-400">
                    <Heart className="w-3.5 h-3.5" />
                    <MessageCircle className="w-3.5 h-3.5" />
                    <RefreshCw className="w-3.5 h-3.5" />
                    <Send className="w-3.5 h-3.5" />
                  </div>
                </div>
              </div>

              {/* 2. Audience Incoming Comment */}
              <div className="flex gap-2.5">
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-7 h-7 rounded-full bg-gray-200 dark:bg-white/15 flex items-center justify-center text-[10px] font-bold text-gray-600 dark:text-gray-300">
                    BT
                  </div>
                  <div className="w-[1.5px] flex-1 bg-gray-200 dark:bg-white/15 mt-1.5 min-h-[16px]" />
                </div>

                <div className="flex-1 min-w-0 pb-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="font-bold text-xs text-gray-900 dark:text-white">
                      budi_threads
                    </span>
                    <span className="text-[10px] text-gray-400">baru saja</span>
                  </div>
                  <p className="text-[11.5px] text-gray-800 dark:text-gray-200 mt-0.5 break-words">
                    {simInput.trim() || `${firstKeyword} kak!`}
                  </p>
                </div>
              </div>

              {/* 3. Bot Automated Reply */}
              <div className="flex gap-2.5">
                <div className="flex flex-col items-center shrink-0">
                  <div className="w-7 h-7 rounded-full overflow-hidden border border-orange-400/50 bg-gray-100">
                    <img
                      src={previewAvatarUrl}
                      alt={previewUsername}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          "/images/instagram/rcm-avatar.png";
                      }}
                    />
                  </div>
                </div>

                <div className="flex-1 min-w-0 space-y-1.5">
                  <div className="flex items-center justify-between gap-1.5 flex-wrap">
                    <div className="flex items-center gap-1 min-w-0">
                      <span className="font-bold text-xs text-gray-900 dark:text-white truncate">
                        {previewUsername}
                      </span>
                      <span
                        className={`inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold uppercase ${
                          displayedReplyMode === "AI"
                            ? "bg-violet-500/15 text-violet-600 dark:text-violet-400"
                            : "bg-orange-500/15 text-orange-600 dark:text-orange-400"
                        }`}
                      >
                        {displayedReplyMode === "AI" ? (
                          <Bot className="w-2.5 h-2.5" />
                        ) : (
                          <Zap className="w-2.5 h-2.5" />
                        )}
                        {displayedReplyMode}
                      </span>
                    </div>
                    <span className="text-[9px] font-mono text-gray-400">
                      {displayedReplyText.length}/500
                    </span>
                  </div>

                  <div className="rounded-2xl rounded-tl-xs bg-gray-100 dark:bg-[#1E1E24] border border-gray-200/70 dark:border-white/10 p-2.5 text-[11.5px] leading-relaxed text-gray-900 dark:text-white whitespace-pre-wrap break-words">
                    {simLoading ? (
                      <span className="inline-flex items-center gap-1.5 text-gray-500 dark:text-gray-400">
                        <Loader2 className="w-3 h-3 animate-spin" />
                        Menghasilkan balasan...
                      </span>
                    ) : (
                      displayedReplyText
                    )}
                  </div>

                  {simResult?.reason && (
                    <p className="text-[9.5px] text-gray-400 flex items-center gap-1 leading-snug">
                      <Sparkles className="w-2.5 h-2.5 text-orange-500 shrink-0" />
                      <span>{simResult.reason}</span>
                    </p>
                  )}
                </div>
              </div>
            </div>

            {/* Interactive Comment Simulator Input Bar at Bottom of iPhone */}
            <div className="p-2.5 border-t border-gray-100 dark:border-white/10 bg-gray-50/90 dark:bg-[#141418] shrink-0">
              <div className="flex items-center gap-1.5 bg-white dark:bg-[#1E1E24] border border-gray-200 dark:border-white/15 rounded-full pl-3 pr-1 py-1">
                <input
                  type="text"
                  value={simInput}
                  onChange={(e) => setSimInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      e.stopPropagation();
                      onRunSimulation();
                    }
                  }}
                  placeholder="Tes komentar audiens..."
                  className="flex-1 bg-transparent text-[11px] text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none min-w-0"
                />
                <button
                  type="button"
                  onClick={() => onRunSimulation()}
                  disabled={simLoading}
                  className="px-2.5 py-1 rounded-full bg-[#f97316] hover:bg-[#ea580c] text-white text-[10px] font-bold flex items-center gap-1 shrink-0 disabled:opacity-50 cursor-pointer transition-colors"
                >
                  {simLoading ? (
                    <Loader2 className="w-3 h-3 animate-spin" />
                  ) : (
                    <Send className="w-2.5 h-2.5" />
                  )}
                  <span>Uji</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
