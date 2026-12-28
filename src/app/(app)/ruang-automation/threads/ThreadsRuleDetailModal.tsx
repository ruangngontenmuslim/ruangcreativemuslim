"use client";

import React, { useMemo, useState } from "react";
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  ExternalLink,
  Eye,
  EyeOff,
  Loader2,
  MessageSquare,
  Pencil,
  RefreshCw,
  TrendingUp,
  X,
  XCircle,
} from "lucide-react";
import { formatDateTimeId, formatFunnelPercentage } from "../utils/automationHelpers";
import { parseThreadsProductContext } from "@/lib/ai/threadsProductContext";
import type { ThreadsPostItem } from "./ThreadsPhonePreview";

export interface ThreadsRuleDetailItem {
  id: string;
  name: string;
  triggerType: string;
  specificPostId?: string | null;
  specificPostText?: string | null;
  mode: string;
  keywords?: string[] | null;
  keywordMatchStyle?: string | null;
  replyTemplates?: string[] | null;
  replyCtaUrl?: string | null;
  aiEnabled?: boolean;
  aiPersona?: string | null;
  aiProductContext?: string | null;
  aiCtaLink?: string | null;
  aiTone?: string | null;
  aiModel?: string | null;
  replyToLevel?: string | null;
  maxRepliesPerUser?: number | null;
  isActive?: boolean;
}

export interface ThreadsRuleLogItem {
  id: string;
  ruleId?: string | null;
  fromUsername: string;
  incomingText: string;
  outgoingText?: string | null;
  replyMode: string;
  status: string;
  errorMessage?: string | null;
  isHidden?: boolean;
  createdAt?: string | null;
}

interface ThreadsRuleDetailModalProps {
  detailRuleId: string | null;
  onClose: () => void;
  rules: ThreadsRuleDetailItem[];
  threadsPosts: ThreadsPostItem[];
  accountUsername?: string | null;
  logs: ThreadsRuleLogItem[];
  onEditRule: (rule: ThreadsRuleDetailItem) => void;
  onRetryAllFailed: (ruleId: string) => Promise<void>;
  onRetrySingleLog: (logId: string) => Promise<void>;
  onToggleHideLog: (logId: string, hide: boolean) => Promise<void>;
  isRetryingFailed: boolean;
}

function getModeDisplayLabel(mode?: string): string {
  if (mode === "KEYWORD_ONLY") return "Kata Kunci / Template Saja";
  if (mode === "AI_ONLY") return "AI Smart Reply Penuh";
  return "Hybrid (Kata Kunci + AI)";
}

export function ThreadsRuleDetailModal({
  detailRuleId,
  onClose,
  rules,
  threadsPosts,
  accountUsername,
  logs,
  onEditRule,
  onRetryAllFailed,
  onRetrySingleLog,
  onToggleHideLog,
  isRetryingFailed,
}: ThreadsRuleDetailModalProps) {
  const [logPage, setLogPage] = useState(1);
  const [mountNowMs] = useState(() => Date.now());
  const LOGS_PER_PAGE = 10;

  const detailRule = useMemo(
    () =>
      detailRuleId
        ? (rules || []).find((r) => r.id === detailRuleId) || null
        : null,
    [detailRuleId, rules]
  );

  const fourteenDaysAgoMs = mountNowMs - 14 * 24 * 60 * 60 * 1000;

  const allRuleLogs = useMemo(() => {
    if (!detailRule) return [];
    return (logs || []).filter((l) => l.ruleId === detailRule.id);
  }, [detailRule, logs]);

  const recent14dLogs = useMemo(
    () =>
      allRuleLogs.filter((l) => {
        const ts = l.createdAt ? new Date(l.createdAt).getTime() : mountNowMs;
        return ts >= fourteenDaysAgoMs;
      }),
    [allRuleLogs, fourteenDaysAgoMs, mountNowMs]
  );

  if (!detailRuleId || !detailRule) return null;

  const totalLogPages = Math.ceil(recent14dLogs.length / LOGS_PER_PAGE) || 1;
  const activePage = Math.min(logPage, totalLogPages);
  const startLogIdx = (activePage - 1) * LOGS_PER_PAGE;
  const endLogIdx = startLogIdx + LOGS_PER_PAGE;
  const paginatedRecentLogs = recent14dLogs.slice(startLogIdx, endLogIdx);

  const matchedPost = detailRule.specificPostId
    ? threadsPosts.find((p) => String(p.id) === String(detailRule.specificPostId)) || null
    : null;

  const postPermalink =
    matchedPost?.permalink ||
    (accountUsername
      ? `https://www.threads.net/@${accountUsername.replace(/^@/, "")}`
      : "https://www.threads.net/");

  // Metrik All-Time murni dari log aturan ini
  const sentLogs = allRuleLogs.filter((l) => l.status === "SENT");
  const kpiSent = sentLogs.length;
  const kpiKeyword = sentLogs.filter((l) => l.replyMode === "KEYWORD").length;
  const kpiAi = sentLogs.filter((l) => l.replyMode === "AI").length;
  const kpiFailed = allRuleLogs.filter((l) => l.status === "FAILED").length;
  const totalAttempts = kpiSent + kpiFailed;
  const successRatePct =
    totalAttempts > 0 ? Math.min(100, Math.round((kpiSent / totalAttempts) * 100)) : 100;
  const successRateLabel = totalAttempts > 0 ? `${successRatePct}%` : "0%";
  const uniqueUsersCount = new Set(
    sentLogs.map((l) => l.fromUsername.replace(/^@/, "").toLowerCase()).filter(Boolean)
  ).size;

  // Metrik 14 Hari Terakhir
  const sent14d = recent14dLogs.filter((l) => l.status === "SENT").length;
  const failed14d = recent14dLogs.filter((l) => l.status === "FAILED").length;
  const failedLogsCount = failed14d;
  const attempts14d = sent14d + failed14d;

  const sendStat = formatFunnelPercentage(kpiSent, totalAttempts);
  const keywordStat = formatFunnelPercentage(kpiKeyword, kpiSent);
  const aiStat = formatFunnelPercentage(kpiAi, kpiSent);
  const activity14dStat = formatFunnelPercentage(sent14d, attempts14d);

  const waffleItems = [
    {
      id: "sent_rate",
      title: "Berhasil Terkirim",
      description: "Rasio balasan sukses dari seluruh komentar yang diproses",
      pctLabel: totalAttempts > 0 ? sendStat.pctLabel : "0%",
      blocksFilled: sendStat.blocksFilled,
      countLabel: `${kpiSent} Terkirim`,
      solidBg: "bg-[#059669]",
      pastelBg: "bg-[#D1FAE5] dark:bg-[#059669]/25",
      textColor: "text-[#059669] dark:text-[#34d399]",
    },
    {
      id: "keyword_share",
      title: "Via Kata Kunci",
      description: "Porsi balasan cepat menggunakan template kata kunci",
      pctLabel: keywordStat.pctLabel,
      blocksFilled: keywordStat.blocksFilled,
      countLabel: `${kpiKeyword} Balasan`,
      solidBg: "bg-[#f97316]",
      pastelBg: "bg-[#FFEDD5] dark:bg-[#f97316]/25",
      textColor: "text-[#ea580c] dark:text-[#fb923c]",
    },
    {
      id: "ai_share",
      title: "Via Balasan Pintar",
      description: "Porsi komentar yang dijawab AI berdasarkan info produk",
      pctLabel: aiStat.pctLabel,
      blocksFilled: aiStat.blocksFilled,
      countLabel: `${kpiAi} Balasan`,
      solidBg: "bg-[#1D4ED8]",
      pastelBg: "bg-[#DBEAFE] dark:bg-[#1D4ED8]/25",
      textColor: "text-[#1D4ED8] dark:text-[#60a5fa]",
    },
    {
      id: "recent_14d",
      title: "Performa 14 Hari",
      description: "Keberhasilan pengiriman balasan dalam 14 hari terakhir",
      pctLabel: attempts14d > 0 ? activity14dStat.pctLabel : "0%",
      blocksFilled: activity14dStat.blocksFilled,
      countLabel: `${sent14d} / ${attempts14d} Sukses`,
      solidBg: "bg-[#D97706]",
      pastelBg: "bg-[#FEF3C7] dark:bg-[#D97706]/25",
      textColor: "text-[#D97706] dark:text-[#fbbf24]",
    },
  ];

  const detailKeywords = Array.isArray(detailRule.keywords)
    ? detailRule.keywords.filter((k) => Boolean(k?.trim()))
    : [];
  const detailReplyTemplates = Array.isArray(detailRule.replyTemplates)
    ? detailRule.replyTemplates.filter((t) => Boolean(t?.trim()))
    : [];
  const parsedProductInfo = parseThreadsProductContext(detailRule.aiProductContext);
  const hasAnyProductField =
    Boolean(parsedProductInfo.productName) ||
    Boolean(parsedProductInfo.productSolution) ||
    Boolean(parsedProductInfo.productPriceInfo) ||
    Boolean(parsedProductInfo.productFaq) ||
    Boolean(parsedProductInfo.productBoundaries);

  const isHybrid = detailRule.mode === "HYBRID" || !detailRule.mode;
  const isKeywordOnly = detailRule.mode === "KEYWORD_ONLY";
  const isAiOnly = detailRule.mode === "AI_ONLY";

  const configItems = [
    {
      label: "Target Postingan",
      value:
        detailRule.triggerType === "SPECIFIC_POST" ? "Postingan Tertentu" : "Semua Postingan",
      badgeType: "neutral" as const,
    },
    {
      label: "Mode Balasan",
      value: getModeDisplayLabel(detailRule.mode),
      badgeType: "neutral" as const,
    },
    {
      label: "Kedalaman Komentar",
      value:
        detailRule.replyToLevel === "ALL_LEVELS"
          ? "Semua Komentar & Balasan"
          : "Komentar Utama Saja",
      badgeType: "neutral" as const,
    },
    {
      label: "Logika Kata Kunci",
      value:
        detailKeywords.length > 0
          ? detailRule.keywordMatchStyle || "Contains"
          : "Semua Komentar",
      badgeType: "neutral" as const,
    },
    {
      label: "Balasan Template",
      value: isKeywordOnly || isHybrid ? "Aktif" : "Nonaktif",
      badgeType: isKeywordOnly || isHybrid ? ("active" as const) : ("off" as const),
    },
    {
      label: "Balasan AI",
      value: (isHybrid || isAiOnly) && detailRule.aiEnabled !== false ? "Aktif" : "Nonaktif",
      badgeType:
        (isHybrid || isAiOnly) && detailRule.aiEnabled !== false
          ? ("active" as const)
          : ("off" as const),
    },
    {
      label: "Batas Balas / Akun",
      value: `Maks ${detailRule.maxRepliesPerUser || 2} kali`,
      badgeType: "neutral" as const,
    },
  ];

  return (
    <div className="fixed inset-0 z-[145] flex items-center justify-center p-2 sm:p-4 bg-black/70 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246] rounded-2xl sm:rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl overflow-hidden animate-in zoom-in-95 duration-200">
        {/* HEADER MODAL DETAIL (1:1 InstagramRuleDetailModal) */}
        <div className="px-5 sm:px-7 py-3.5 sm:py-4 border-b border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] shrink-0 space-y-1.5 sm:space-y-1">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-center gap-2 sm:gap-2.5">
              <h3 className="text-base sm:text-lg font-black text-gray-900 dark:text-white truncate">
                {detailRule.name}
              </h3>
              <span
                className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-bold shrink-0 whitespace-nowrap ${
                  detailRule.isActive
                    ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20"
                    : "bg-gray-100 dark:bg-white/10 text-gray-500"
                }`}
              >
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    detailRule.isActive ? "bg-emerald-500" : "bg-gray-400"
                  }`}
                />
                {detailRule.isActive ? "Berjalan" : "Nonaktif"}
              </span>

              {detailRule.triggerType === "SPECIFIC_POST" && detailRule.specificPostId && (
                <a
                  href={postPermalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden md:inline-flex text-xs font-semibold text-orange-600 dark:text-orange-400 hover:underline items-center gap-1 shrink-0 ml-1"
                  title="Buka Postingan Threads"
                >
                  Lihat Post <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
              {detailRule.triggerType === "SPECIFIC_POST" && detailRule.specificPostId && (
                <a
                  href={postPermalink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="md:hidden w-8 h-8 rounded-xl border border-gray-200 dark:border-[#2C3246] flex items-center justify-center text-orange-600 dark:text-orange-400 hover:bg-orange-50 dark:hover:bg-orange-500/10 transition-colors cursor-pointer"
                  title="Lihat Postingan Threads"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}

              <button
                type="button"
                onClick={() => {
                  onClose();
                  onEditRule(detailRule);
                }}
                className="w-8 h-8 sm:w-auto sm:px-3 sm:py-1.5 rounded-xl border border-gray-200 dark:border-[#2C3246] text-xs font-bold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                title="Edit Otomasi"
              >
                <Pencil className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Edit Otomasi</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                className="w-8 h-8 rounded-xl border border-gray-200 dark:border-[#2C3246] flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                title="Tutup Modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          <p className="text-xs text-gray-500 dark:text-gray-400 leading-relaxed">
            Analitik performa keseluruhan (All-Time), rincian konfigurasi aturan, dan riwayat log
            komentar 14 hari terakhir.
          </p>
        </div>

        {/* BODY MODAL DETAIL */}
        <div className="p-5 sm:p-7 overflow-y-auto space-y-6 flex-1 bg-gray-50/50 dark:bg-[#0A1128]">
          {/* 1. 6 KPI METRIC CARDS (Real Data Threads) */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-3.5 shadow-2xs">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 block whitespace-nowrap">
                Terkirim
              </span>
              <span className="text-xl sm:text-2xl font-black text-gray-900 dark:text-white mt-1 block">
                {kpiSent}
              </span>
              <span className="text-[10px] text-gray-400 whitespace-nowrap">Balasan terkirim</span>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-3.5 shadow-2xs">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 block whitespace-nowrap">
                Keyword
              </span>
              <span className="text-xl sm:text-2xl font-black text-orange-600 dark:text-orange-400 mt-1 block">
                {kpiKeyword}
              </span>
              <span className="text-[10px] text-gray-400 whitespace-nowrap">Via kata kunci</span>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-3.5 shadow-2xs">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 block whitespace-nowrap">
                Balasan AI
              </span>
              <span className="text-xl sm:text-2xl font-black text-blue-600 dark:text-blue-400 mt-1 block">
                {kpiAi}
              </span>
              <span className="text-[10px] text-gray-400 whitespace-nowrap">Via AI pintar</span>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-3.5 shadow-2xs">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 block whitespace-nowrap">
                Gagal
              </span>
              <span className="text-xl sm:text-2xl font-black text-rose-600 dark:text-rose-400 mt-1 block">
                {kpiFailed}
              </span>
              <span className="text-[10px] text-gray-400 whitespace-nowrap">Gagal terkirim</span>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-3.5 shadow-2xs">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 block whitespace-nowrap">
                Tingkat Sukses
              </span>
              <span className="text-xl sm:text-2xl font-black text-emerald-600 dark:text-emerald-400 mt-1 block">
                {successRateLabel}
              </span>
              <span className="text-[10px] text-gray-400 whitespace-nowrap">Rasio terkirim</span>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-3.5 shadow-2xs">
              <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-gray-400 block whitespace-nowrap">
                Audiens Unik
              </span>
              <span className="text-xl sm:text-2xl font-black text-amber-600 dark:text-amber-400 mt-1 block">
                {uniqueUsersCount}
              </span>
              <span className="text-[10px] text-gray-400 whitespace-nowrap">Akun terbalas</span>
            </div>
          </div>

          {/* 2. PERFORMA OTOMASI (WAFFLE CHART 10x10 - 1:1 IG DETAIL) */}
          <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 sm:p-6 space-y-4">
            <div>
              <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-emerald-500" /> Performa Otomasi
              </h4>
              <p className="text-[11px] text-gray-500">
                Rasio pengiriman balasan, pembagian jalur Kata Kunci vs AI, dan aktivitas 14 hari
                terakhir
              </p>
            </div>

            <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 sm:gap-6 pt-2">
              {waffleItems.map((item) => (
                <div
                  key={item.id}
                  className="p-4 sm:p-5 rounded-2xl bg-gray-50/70 dark:bg-[#0A1128] border border-gray-200/80 dark:border-[#2C3246] flex flex-col justify-between"
                >
                  <div className="grid grid-cols-10 gap-1 w-full max-w-[140px] aspect-square mx-auto mb-4">
                    {Array.from({ length: 100 }).map((_, idx) => {
                      const row = Math.floor(idx / 10);
                      const col = idx % 10;
                      const fromBottom = 9 - row;
                      const blockIndex = fromBottom * 10 + col;
                      const isFilled = blockIndex < item.blocksFilled;

                      return (
                        <div
                          key={idx}
                          className={`w-full aspect-square rounded-[2px] transition-colors duration-200 ${
                            isFilled ? item.solidBg : item.pastelBg
                          }`}
                        />
                      );
                    })}
                  </div>

                  <div className="space-y-1">
                    <div className={`text-2xl sm:text-3xl font-black ${item.textColor}`}>
                      {item.pctLabel}
                    </div>
                    <div className="font-bold text-xs sm:text-sm text-gray-900 dark:text-white">
                      {item.title}
                    </div>
                    <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-snug">
                      {item.description}
                    </p>
                    <div className="pt-1.5">
                      <span className="inline-block text-[10px] sm:text-[11px] font-bold text-gray-700 dark:text-gray-300 bg-white dark:bg-[#141B31] px-2 py-0.5 rounded-md border border-gray-200/80 dark:border-[#2C3246] shadow-2xs">
                        {item.countLabel}
                      </span>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* 3. KONFIGURASI & KONTEN OTOMASI (5 + 7 GRID - 1:1 IG DETAIL) */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5">
            {/* Konfigurasi Otomasi (5 Kolom Kiri) */}
            <div className="lg:col-span-5 rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 space-y-3.5">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  Konfigurasi Otomasi
                </h4>
                <p className="text-[11px] text-gray-500">
                  Pengaturan pemicu, mode balasan, dan batasan yang diterapkan pada aturan ini
                </p>
              </div>

              <div className="divide-y divide-gray-100 dark:divide-white/5">
                {configItems.map((item) => (
                  <div
                    key={item.label}
                    className="py-2.5 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="font-semibold text-gray-700 dark:text-gray-300 shrink-0">
                      {item.label}
                    </span>
                    {item.badgeType === "active" ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold inline-flex items-center gap-1 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                        <CheckCircle2 className="w-3 h-3" /> {item.value}
                      </span>
                    ) : item.badgeType === "off" ? (
                      <span className="px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-gray-100 dark:bg-white/5 text-gray-400">
                        {item.value}
                      </span>
                    ) : (
                      <span className="text-right font-semibold text-gray-900 dark:text-white truncate">
                        {item.value}
                      </span>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Konten Otomasi (7 Kolom Kanan) */}
            <div className="lg:col-span-7 rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 space-y-4">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white">
                  Konten Otomasi
                </h4>
                <p className="text-[11px] text-gray-500">
                  Detail kata kunci pemicu, variasi balasan template, dan info produk untuk balasan
                  AI
                </p>
              </div>

              <div className="space-y-3 text-xs">
                {/* Kata Kunci Pemicu */}
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200/80 dark:border-[#2C3246]">
                  <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block mb-1.5">
                    Kata Kunci Pemicu
                  </span>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    {detailKeywords.length === 0 ? (
                      <span className="px-2 py-0.5 rounded bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold text-[11px]">
                        Semua Komentar (Semua Kata)
                      </span>
                    ) : (
                      detailKeywords.map((kw, i) => (
                        <span
                          key={i}
                          className="px-2.5 py-0.5 rounded-md bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] font-bold text-gray-800 dark:text-gray-200"
                        >
                          {kw}
                        </span>
                      ))
                    )}
                  </div>
                </div>

                {/* Variasi Balasan Komentar */}
                {!isAiOnly && (
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200/80 dark:border-[#2C3246] space-y-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                      Variasi Balasan Komentar ({detailReplyTemplates.length})
                    </span>
                    {detailReplyTemplates.length === 0 ? (
                      <span className="text-gray-400 italic block">
                        Belum ada variasi balasan template diisi
                      </span>
                    ) : (
                      <ul className="list-disc list-inside space-y-1.5 text-gray-700 dark:text-gray-300">
                        {detailReplyTemplates.map((rep, i) => (
                          <li key={i} className="leading-relaxed break-words">
                            {rep}
                          </li>
                        ))}
                      </ul>
                    )}
                    {detailRule.replyCtaUrl && (
                      <div className="pt-2 border-t border-gray-200/60 dark:border-[#2C3246] flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-orange-600 dark:text-orange-400 shrink-0">
                          Link CTA Publik
                        </span>
                        <a
                          href={detailRule.replyCtaUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 dark:text-blue-400 hover:underline truncate"
                        >
                          {detailRule.replyCtaUrl}
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Info Produk & Gaya Balasan AI */}
                {!isKeywordOnly && (
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200/80 dark:border-[#2C3246] space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Info Produk &amp; Gaya Balasan
                      </span>
                      <span className="text-[10px] font-semibold text-gray-500 dark:text-gray-400">
                        {detailRule.aiTone || "Ramah & Natural"}
                      </span>
                    </div>

                    {hasAnyProductField ? (
                      <div className="space-y-1.5 text-gray-700 dark:text-gray-300 leading-relaxed">
                        {parsedProductInfo.productName && (
                          <div>
                            <strong className="text-gray-900 dark:text-white">Produk:</strong>{" "}
                            {parsedProductInfo.productName}
                          </div>
                        )}
                        {parsedProductInfo.productSolution && (
                          <div>
                            <strong className="text-gray-900 dark:text-white">Manfaat:</strong>{" "}
                            {parsedProductInfo.productSolution}
                          </div>
                        )}
                        {parsedProductInfo.productPriceInfo && (
                          <div>
                            <strong className="text-gray-900 dark:text-white">Harga:</strong>{" "}
                            {parsedProductInfo.productPriceInfo}
                          </div>
                        )}
                        {parsedProductInfo.productFaq && (
                          <div>
                            <strong className="text-gray-900 dark:text-white">FAQ:</strong>{" "}
                            {parsedProductInfo.productFaq}
                          </div>
                        )}
                        {parsedProductInfo.productBoundaries && (
                          <div>
                            <strong className="text-gray-900 dark:text-white">Batasan:</strong>{" "}
                            {parsedProductInfo.productBoundaries}
                          </div>
                        )}
                      </div>
                    ) : (
                      <p className="text-gray-400 italic">
                        Belum ada rincian info produk khusus (balasan menyesuaikan isi postingan)
                      </p>
                    )}

                    {detailRule.aiCtaLink && (
                      <div className="pt-2 border-t border-gray-200/60 dark:border-[#2C3246] flex items-center justify-between gap-2 text-[11px]">
                        <span className="font-bold text-orange-600 dark:text-orange-400 shrink-0">
                          Link Produk / CTA AI
                        </span>
                        <a
                          href={detailRule.aiCtaLink}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-blue-600 dark:text-blue-400 hover:underline truncate"
                        >
                          {detailRule.aiCtaLink}
                        </a>
                      </div>
                    )}
                  </div>
                )}

                {/* Postingan Tertentu (Jika dipilih) */}
                {detailRule.triggerType === "SPECIFIC_POST" && detailRule.specificPostText && (
                  <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200/80 dark:border-[#2C3246] space-y-1">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 block">
                      Postingan Target
                    </span>
                    <p className="text-gray-700 dark:text-gray-300 leading-relaxed line-clamp-3">
                      {detailRule.specificPostText}
                    </p>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* 4. LOG KOMENTAR (14 HARI TERAKHIR) DALAM TABEL LENGKAP + PAGINASI */}
          <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <h4 className="text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                  <MessageSquare className="w-4 h-4 text-orange-500" /> Log Komentar
                </h4>
                <p className="text-xs text-gray-500">
                  Log ini menampilkan komentar Threads dari 14 hari terakhir yang memicu aturan ini
                </p>
              </div>

              <button
                type="button"
                disabled={isRetryingFailed || failedLogsCount === 0}
                onClick={() => onRetryAllFailed(detailRule.id)}
                className="px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white hover:bg-gray-50 dark:bg-[#0A1128] dark:hover:bg-[#1f2947] text-gray-700 dark:text-gray-200 font-bold disabled:opacity-50 text-xs inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-not-allowed self-start sm:self-auto"
              >
                {isRetryingFailed ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin text-orange-500" />
                ) : (
                  <RefreshCw className="w-3.5 h-3.5 text-orange-500" />
                )}
                <span>
                  Coba Lagi Semua yang Gagal{" "}
                  {failedLogsCount > 0 ? `(${failedLogsCount})` : ""}
                </span>
              </button>
            </div>

            <div className="overflow-x-auto border border-gray-200 dark:border-[#2C3246] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-gray-50 dark:bg-[#0A1128] border-b border-gray-200 dark:border-[#2C3246] text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                    <th className="py-3 px-4">Komentar</th>
                    <th className="py-3 px-4">Balasan Terkirim</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4">Diproses pada</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                  {recent14dLogs.length === 0 ? (
                    <tr>
                      <td colSpan={5} className="py-10 text-center text-gray-400">
                        Belum ada komentar dalam 14 hari terakhir untuk aturan otomasi ini.
                      </td>
                    </tr>
                  ) : (
                    paginatedRecentLogs.map((log) => {
                      const isSent = log.status === "SENT";
                      const isFailed = log.status === "FAILED";
                      return (
                        <tr
                          key={log.id}
                          className="hover:bg-gray-50/70 dark:hover:bg-[#1f2947]/40 transition-colors"
                        >
                          <td className="py-3 px-4 max-w-[220px]">
                            <div className="font-bold text-gray-900 dark:text-white">
                              @{log.fromUsername.replace(/^@/, "")}
                            </div>
                            <div className="text-gray-600 dark:text-gray-300 mt-0.5 break-words">
                              &quot;{log.incomingText || "-"}&quot;
                            </div>
                          </td>

                          <td className="py-3 px-4 max-w-[290px]">
                            <div className="mb-1">
                              <span className="px-1.5 py-0.5 rounded bg-orange-500/10 text-orange-600 dark:text-orange-400 text-[9.5px] font-bold uppercase">
                                {log.replyMode}
                              </span>
                            </div>
                            {log.outgoingText ? (
                              <div className="text-gray-700 dark:text-gray-200 whitespace-pre-wrap break-words leading-relaxed">
                                {log.outgoingText}
                              </div>
                            ) : (
                              <span className="text-gray-400">-</span>
                            )}
                            {isFailed && log.errorMessage && (
                              <div className="text-[10px] font-semibold text-rose-500 mt-1">
                                {log.errorMessage}
                              </div>
                            )}
                          </td>

                          <td className="py-3 px-4 whitespace-nowrap">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                                isSent
                                  ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                                  : isFailed
                                  ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                                  : "bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400"
                              }`}
                            >
                              {isSent ? (
                                <>
                                  <CheckCircle2 className="w-3 h-3" /> Terkirim
                                </>
                              ) : isFailed ? (
                                <>
                                  <XCircle className="w-3 h-3" /> Gagal
                                </>
                              ) : (
                                "Dilewati"
                              )}
                            </span>
                          </td>

                          <td className="py-3 px-4 text-gray-500 dark:text-gray-400 whitespace-nowrap">
                            {formatDateTimeId(log.createdAt)}
                          </td>

                          <td className="py-3 px-4 text-right whitespace-nowrap">
                            <div className="inline-flex items-center gap-1.5">
                              {isFailed && (
                                <button
                                  type="button"
                                  onClick={() => onRetrySingleLog(log.id)}
                                  className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-bold cursor-pointer"
                                >
                                  Kirim Ulang
                                </button>
                              )}
                              <button
                                type="button"
                                onClick={() => onToggleHideLog(log.id, !log.isHidden)}
                                className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-[#2C3246] hover:bg-gray-100 dark:hover:bg-[#1f2947] text-gray-700 dark:text-gray-200 text-[11px] font-bold inline-flex items-center gap-1 cursor-pointer"
                                title={
                                  log.isHidden
                                    ? "Tampilkan komentar"
                                    : "Sembunyikan komentar audiens"
                                }
                              >
                                {log.isHidden ? (
                                  <>
                                    <Eye className="w-3 h-3" /> Tampilkan
                                  </>
                                ) : (
                                  <>
                                    <EyeOff className="w-3 h-3" /> Sembunyikan
                                  </>
                                )}
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>

            {totalLogPages > 1 && (
              <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-[#2C3246] text-xs text-gray-500">
                <div className="text-xs text-gray-500 dark:text-gray-400">
                  Menampilkan{" "}
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {startLogIdx + 1}
                  </span>{" "}
                  sampai{" "}
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {Math.min(endLogIdx, recent14dLogs.length)}
                  </span>{" "}
                  dari{" "}
                  <span className="font-semibold text-gray-900 dark:text-white">
                    {recent14dLogs.length}
                  </span>{" "}
                  log
                </div>

                <div className="flex items-center gap-1.5">
                  <button
                    type="button"
                    disabled={activePage === 1}
                    onClick={() => setLogPage((p) => Math.max(1, Math.min(p, totalLogPages) - 1))}
                    className="h-8 px-2.5 sm:px-3 rounded-lg border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:bg-gray-50 dark:hover:bg-[#1f2947] text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    <span className="hidden sm:inline">Prev</span>
                  </button>

                  <div className="flex items-center gap-1">
                    {Array.from({ length: totalLogPages }, (_, i) => i + 1)
                      .filter(
                        (page) =>
                          page === 1 || page === totalLogPages || Math.abs(page - activePage) <= 1
                      )
                      .map((page, idx, arr) => {
                        const prevPage = arr[idx - 1];
                        const hasGap = prevPage && page - prevPage > 1;
                        return (
                          <React.Fragment key={page}>
                            {hasGap && (
                              <span className="w-6 h-8 flex items-center justify-center text-gray-400 dark:text-gray-500 text-xs">
                                ...
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setLogPage(page)}
                              className={`w-8 h-8 shrink-0 flex items-center justify-center rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                activePage === page
                                  ? "bg-orange-500 text-white border border-orange-500 shadow-sm"
                                  : "border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:bg-gray-50 dark:hover:bg-[#1f2947] text-gray-700 dark:text-gray-300 font-bold"
                              }`}
                            >
                              {page}
                            </button>
                          </React.Fragment>
                        );
                      })}
                  </div>

                  <button
                    type="button"
                    disabled={activePage === totalLogPages}
                    onClick={() => setLogPage((p) => Math.min(totalLogPages, p + 1))}
                    className="h-8 px-2.5 sm:px-3 rounded-lg border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:bg-gray-50 dark:hover:bg-[#1f2947] text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                  >
                    <span className="hidden sm:inline">Next</span>
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
