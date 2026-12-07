"use client";

import React, { useEffect, useRef, useState } from "react";
import {
  Clock,
  ExternalLink,
  Loader2,
  RotateCcw,
  Send,
  Sparkles,
} from "lucide-react";
import {
  AI_CS_STAGE_META,
  AiCsChatMessage,
  AiCsConfig,
  AiCsFunnelStage,
  AiCsTriggerSource,
  STORY_MENTION_SYNTHETIC_MESSAGE,
  normalizeAiCsConfig,
} from "@/lib/ai/instagramAiCsTypes";

interface AiCsPhoneSimulatorProps {
  aiCsConfig?: Partial<AiCsConfig> | null;
  previewAvatarUrl: string;
  previewUsername: string;
  triggerSource?: AiCsTriggerSource;
}

interface SimMessage extends AiCsChatMessage {
  id: string;
  modelUsed?: string;
  latencyMs?: number;
}

const SAMPLE_SIM_PROSPECTS = [
  { firstName: "Budi", username: "budi_kreator" },
  { firstName: "Sari", username: "sari.harian" },
  { firstName: "Rina", username: "rina_digital" },
  { firstName: "Fajar", username: "fajar_konten" },
];

export function AiCsPhoneSimulator({
  aiCsConfig,
  previewAvatarUrl,
  previewUsername,
  triggerSource = "DM",
}: AiCsPhoneSimulatorProps) {
  const config = normalizeAiCsConfig(aiCsConfig);

  const [messages, setMessages] = useState<SimMessage[]>([]);
  const [currentStage, setCurrentStage] = useState<AiCsFunnelStage>("TANYA");
  const [linkSentCount, setLinkSentCount] = useState(0);
  const [prospectIdx, setProspectIdx] = useState(0);
  const [inputValue, setInputValue] = useState("");
  const [isSending, setIsSending] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [lastMeta, setLastMeta] = useState<{
    modelUsed: string;
    latencyMs: number;
  } | null>(null);

  const activeProspect = SAMPLE_SIM_PROSPECTS[prospectIdx % SAMPLE_SIM_PROSPECTS.length];

  const scrollRef = useRef<HTMLDivElement>(null);
  const msgSeqRef = useRef<number>(0);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [messages, isSending]);

  const handleReset = () => {
    setMessages([]);
    setCurrentStage("TANYA");
    setLinkSentCount(0);
    setProspectIdx((prev) => (prev + 1) % SAMPLE_SIM_PROSPECTS.length);
    setErrorMsg(null);
    setLastMeta(null);
  };

  const sendMessage = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isSending) return;

    setErrorMsg(null);
    setInputValue("");

    msgSeqRef.current += 1;
    const userMsg: SimMessage = {
      id: `u_${msgSeqRef.current}`,
      role: "user",
      text: trimmed,
      timestamp: new Date().toISOString(),
    };

    const nextHistory = [...messages, userMsg];
    setMessages(nextHistory);
    setIsSending(true);

    try {
      const res = await fetch("/api/ruang-automation/ai-cs-simulate", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          config,
          history: messages.map((m) => ({ role: m.role, text: m.text })),
          currentStage,
          linkSentCount,
          userMessage: trimmed,
          senderUsername: activeProspect.username,
          senderFirstName: activeProspect.firstName,
          triggerSource: messages.length === 0 ? triggerSource : "DM",
        }),
      });

      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.success) {
        throw new Error(data?.error || "Gagal mendapatkan respon AI.");
      }

      const replies: string[] = Array.isArray(data.replies) ? data.replies : [];
      const nextStage: AiCsFunnelStage = data.nextStage || currentStage;
      const shouldSendLink = Boolean(data.shouldSendLink);

      const botBubbles: SimMessage[] = replies.map((text, idx) => {
        msgSeqRef.current += 1;
        return {
          id: `a_${msgSeqRef.current}_${idx}`,
          role: "assistant",
          text,
          timestamp: new Date().toISOString(),
          stage: nextStage,
          sentLink: idx === replies.length - 1 && shouldSendLink,
          modelUsed: data.modelUsed,
          latencyMs: data.latencyMs,
        };
      });

      setMessages((prev) => [...prev, ...botBubbles]);
      setCurrentStage(nextStage);
      if (shouldSendLink) {
        setLinkSentCount((prev) => prev + 1);
      }
      if (data.modelUsed) {
        setLastMeta({
          modelUsed: data.modelUsed,
          latencyMs: Number(data.latencyMs) || 0,
        });
      }
    } catch (err: unknown) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal terhubung ke simulator AI CS."
      );
    } finally {
      setIsSending(false);
    }
  };

  const stageMeta = AI_CS_STAGE_META[currentStage] || AI_CS_STAGE_META.TANYA;
  const productLabel = config.productName.trim() || "Magic Voice";

  const quickPrompts: Array<{ label: string; payload: string }> =
    triggerSource === "STORY_MENTION"
      ? [
          {
            label: "Mention Story (tanpa teks)",
            payload: STORY_MENTION_SYNTHETIC_MESSAGE,
          },
          {
            label: "Keren banget kak materinya, izin share di story ya!",
            payload: "Keren banget kak materinya, izin share di story ya!",
          },
          {
            label: "Mau info lebih lanjut kak",
            payload: "Mau info lebih lanjut kak",
          },
        ]
      : triggerSource === "STORY_REPLY"
      ? [
          { label: "Wah boleh kak, mau kak!", payload: "Wah boleh kak, mau kak!" },
          { label: "Gimana caranya kak?", payload: "Gimana caranya kak?" },
          {
            label: `Kak, ${productLabel} itu gimana?`,
            payload: `Kak, ${productLabel} itu gimana?`,
          },
        ]
      : [
          {
            label: `Kak, ${productLabel} itu gimana?`,
            payload: `Kak, ${productLabel} itu gimana?`,
          },
          { label: "Mau kak info dong", payload: "Mau kak info dong" },
          {
            label: "Biasanya teks doang, males rekaman",
            payload: "Biasanya teks doang, males rekaman",
          },
        ];

  return (
    <div className="flex-1 flex flex-col overflow-hidden bg-gray-50/50 dark:bg-[#121214]">
      {/* Live Simulator Status Bar */}
      <div className="px-3 py-1.5 border-b border-gray-200/80 dark:border-white/10 bg-white/90 dark:bg-[#18181b] flex items-center justify-between gap-2 shrink-0">
        <div className="flex items-center gap-1.5 min-w-0">
          <span
            className={`px-1.5 py-0.5 rounded-md border text-[9px] font-bold truncate ${stageMeta.colorClass}`}
          >
            {stageMeta.step}: {stageMeta.label}
          </span>
          <span
            className="text-[9px] text-gray-400 flex items-center gap-0.5 shrink-0"
            title="Jeda acak saat berjalan live di Instagram"
          >
            <Clock className="w-2.5 h-2.5" />
            {config.delayRange}s
          </span>
        </div>

        <button
          type="button"
          onClick={handleReset}
          disabled={isSending || messages.length === 0}
          className="text-[10px] font-bold text-gray-500 hover:text-gray-900 dark:hover:text-white disabled:opacity-40 flex items-center gap-1 cursor-pointer shrink-0 transition-colors"
          title="Ulang simulasi dari Step 1"
        >
          <RotateCcw className="w-3 h-3" />
          <span>Reset</span>
        </button>
      </div>

      {/* Scrollable Live Chat Messages */}
      <div
        ref={scrollRef}
        className="flex-1 overflow-y-auto p-3 space-y-2.5 text-xs select-text"
      >
        {messages.length === 0 ? (
          <div className="h-full flex flex-col items-center justify-center text-center px-2 space-y-3 py-4">
            <div className="w-10 h-10 rounded-2xl bg-gradient-to-tr from-violet-600 to-indigo-500 text-white flex items-center justify-center shadow-md">
              <Sparkles className="w-5 h-5" />
            </div>
            <div className="space-y-1">
              <p className="text-xs font-bold text-gray-900 dark:text-white">
                {triggerSource === "STORY_MENTION"
                  ? "Simulator Live AI CS Story Mention"
                  : triggerSource === "STORY_REPLY"
                  ? "Simulator Live AI CS Story"
                  : "Simulator Live AI CS DM"}
              </p>
              <p className="text-[10px] text-gray-500 dark:text-gray-400 leading-relaxed">
                Tes langsung obrolan 4 tahap dengan Groq sebelum aturan diaktifkan di @{previewUsername}.
              </p>
              <span className="inline-block px-2 py-0.5 rounded-full bg-violet-500/10 text-violet-600 dark:text-violet-400 text-[9px] font-semibold">
                Prospek simulasi: {activeProspect.firstName} (@{activeProspect.username})
              </span>
            </div>
            <div className="w-full space-y-1.5 pt-1">
              <p className="text-[9px] font-bold uppercase tracking-wider text-gray-400">
                Coba Klik Skenario Cepat:
              </p>
              {quickPrompts.map((prompt) => (
                <button
                  key={prompt.label}
                  type="button"
                  onClick={() => sendMessage(prompt.payload)}
                  className="w-full px-2.5 py-1.5 rounded-xl bg-white dark:bg-[#202024] border border-gray-200 dark:border-white/10 hover:border-violet-400 dark:hover:border-violet-500/60 text-[11px] font-medium text-gray-700 dark:text-gray-200 text-left transition-all cursor-pointer truncate shadow-2xs"
                >
                  &ldquo;{prompt.label}&rdquo;
                </button>
              ))}
            </div>
          </div>
        ) : (
          <>
            {messages.map((msg) =>
              msg.role === "user" ? (
                <div
                  key={msg.id}
                  className="flex justify-end animate-in fade-in slide-in-from-bottom-1 duration-150"
                >
                  <div className="max-w-[80%] rounded-2xl rounded-tr-xs bg-[#7048e8] text-white px-3 py-2 shadow-xs text-[11px] leading-relaxed font-medium break-words">
                    {msg.text}
                  </div>
                </div>
              ) : (
                <div
                  key={msg.id}
                  className="flex items-start gap-1.5 animate-in fade-in slide-in-from-bottom-1 duration-150"
                >
                  <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 mt-0.5 border border-gray-200 dark:border-white/10">
                    <img
                      src={previewAvatarUrl}
                      alt={previewUsername}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        (e.currentTarget as HTMLImageElement).src =
                          "/images/instagram/rcm-avatar.png";
                      }}
                    />
                  </div>
                  <div className="max-w-[84%] space-y-1.5">
                    {msg.sentLink ? (
                      config.linkDeliveryFormat === "TEXT_LINK" ? (
                        <div className="rounded-2xl rounded-tl-xs bg-gray-100 dark:bg-[#202024] border border-gray-200/80 dark:border-white/10 px-3 py-2 space-y-1.5 shadow-2xs">
                          <p className="text-[11px] leading-relaxed text-gray-900 dark:text-white whitespace-pre-wrap break-words font-medium">
                            {msg.text}
                          </p>
                          <a
                            href={
                              /^https?:\/\//i.test(config.productUrl)
                                ? config.productUrl
                                : `https://${config.productUrl}`
                            }
                            target="_blank"
                            rel="noopener noreferrer"
                            className="block text-[10.5px] leading-snug text-blue-600 dark:text-blue-400 underline break-all hover:opacity-80"
                          >
                            {/^https?:\/\//i.test(config.productUrl)
                              ? config.productUrl
                              : `https://${config.productUrl}`}
                          </a>
                        </div>
                      ) : (
                        <>
                          <div className="rounded-2xl rounded-tl-xs bg-gray-100 dark:bg-[#202024] border border-gray-200/80 dark:border-white/10 p-2.5 space-y-2 shadow-2xs">
                            <p className="text-[11px] leading-relaxed text-gray-900 dark:text-white whitespace-pre-wrap break-words font-medium">
                              {msg.text}
                            </p>
                            <a
                              href={
                                /^https?:\/\//i.test(config.productUrl)
                                  ? config.productUrl
                                  : `https://${config.productUrl}`
                              }
                              target="_blank"
                              rel="noopener noreferrer"
                              className="w-full py-1.5 px-2.5 rounded-xl bg-white dark:bg-[#2a2a2e] border border-gray-200/80 dark:border-white/15 shadow-2xs text-center text-[11px] font-bold text-violet-600 dark:text-violet-400 flex items-center justify-center gap-1 hover:opacity-90 transition-opacity"
                            >
                              <span className="truncate">
                                {(config.buttonLabel || "Lihat Detail & Akses").slice(0, 20)}
                              </span>
                              <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                            </a>
                          </div>

                          {config.linkDeliveryFormat === "BUTTON_AND_TEXT" && (
                            <div className="rounded-2xl rounded-tl-xs bg-gray-100 dark:bg-[#202024] border border-gray-200/80 dark:border-white/10 px-3 py-2 space-y-1 shadow-2xs">
                              <p className="text-[10.5px] leading-relaxed text-gray-800 dark:text-gray-200 font-medium">
                                Kalau tombol di atas belum muncul di aplikasi IG-nya, bisa langsung klik link ini ya kak 👇
                              </p>
                              <a
                                href={
                                  /^https?:\/\//i.test(config.productUrl)
                                    ? config.productUrl
                                    : `https://${config.productUrl}`
                                }
                                target="_blank"
                                rel="noopener noreferrer"
                                className="block text-[10px] leading-snug text-blue-600 dark:text-blue-400 underline break-all hover:opacity-80"
                              >
                                {/^https?:\/\//i.test(config.productUrl)
                                  ? config.productUrl
                                  : `https://${config.productUrl}`}
                              </a>
                            </div>
                          )}
                        </>
                      )
                    ) : (
                      <div className="rounded-2xl rounded-tl-xs bg-gray-100 dark:bg-[#202024] border border-gray-200/80 dark:border-white/10 px-3 py-2 shadow-2xs">
                        <p className="text-[11px] leading-relaxed text-gray-900 dark:text-white whitespace-pre-wrap break-words font-medium">
                          {msg.text}
                        </p>
                      </div>
                    )}
                  </div>
                </div>
              )
            )}

            {isSending && (
              <div className="flex items-start gap-1.5 animate-in fade-in duration-150">
                <div className="w-5 h-5 rounded-full overflow-hidden shrink-0 mt-0.5 border border-gray-200 dark:border-white/10">
                  <img
                    src={previewAvatarUrl}
                    alt={previewUsername}
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      (e.currentTarget as HTMLImageElement).src =
                        "/images/instagram/rcm-avatar.png";
                    }}
                  />
                </div>
                <div className="px-3 py-2 rounded-2xl rounded-tl-xs bg-gray-100 dark:bg-[#202024] border border-gray-200/80 dark:border-white/10 flex items-center gap-1.5 text-[10px] text-gray-500 dark:text-gray-400">
                  <Loader2 className="w-3 h-3 animate-spin text-violet-500" />
                  <span>Mengetik... (Live jeda {config.delayRange}s)</span>
                </div>
              </div>
            )}

            {currentStage === "HANDOVER_ADMIN" && (
              <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-700 dark:text-rose-300 font-medium text-center leading-snug">
                AI otomatis dijeda ({config.humanTakeoverHours} jam) &amp; dieskalasi ke Admin agar tidak halusinasi. Klik <strong>Reset</strong> untuk simulasi baru.
              </div>
            )}

            {errorMsg && (
              <div className="p-2 rounded-xl bg-rose-500/10 border border-rose-500/20 text-[10px] text-rose-600 dark:text-rose-400 font-medium">
                {errorMsg}
              </div>
            )}
          </>
        )}
      </div>

      {/* Tiny telemetry footer showing live Groq speed */}
      {lastMeta && (
        <div className="px-3 py-1 bg-white/80 dark:bg-[#141417] border-t border-gray-100 dark:border-white/5 flex items-center justify-between text-[9px] text-gray-400 shrink-0">
          <span className="truncate">{lastMeta.modelUsed}</span>
          <span className="shrink-0 font-mono">{lastMeta.latencyMs}ms</span>
        </div>
      )}

      {/* Interactive Instagram DM Bottom Input Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          sendMessage(inputValue);
        }}
        className="flex items-center gap-1.5 px-2.5 py-2 border-t border-gray-100 dark:border-white/10 bg-white dark:bg-black shrink-0"
      >
        <input
          type="text"
          value={inputValue}
          onChange={(e) => setInputValue(e.target.value)}
          disabled={isSending}
          placeholder="Ketik balasan simulasi DM..."
          className="flex-1 min-w-0 px-3 py-1.5 rounded-full bg-gray-100 dark:bg-[#202024] text-[11px] text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-1 focus:ring-violet-500/50"
        />
        <button
          type="submit"
          disabled={isSending || !inputValue.trim()}
          className="w-7 h-7 rounded-full bg-[#7048e8] hover:bg-[#5f3dc4] disabled:opacity-40 text-white flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          title="Kirim pesan simulasi"
        >
          {isSending ? (
            <Loader2 className="w-3.5 h-3.5 animate-spin" />
          ) : (
            <Send className="w-3.5 h-3.5" />
          )}
        </button>
      </form>
    </div>
  );
}
