"use client";

import React, { useEffect, useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  AlertCircle,
  Bot,
  Check,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  Filter,
  KeyRound,
  Loader2,
  MessageSquare,
  MoreVertical,
  Pause,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Send,
  TrendingUp,
  Trash2,
  XCircle,
  Zap,
} from "lucide-react";
import { BackButton } from "@/components/ui/BackButton";
import { Button } from "@/components/ui/Button";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Modal } from "@/components/ui/Modal";
import { Switch } from "@/components/ui/Switch";
import { ThreadsIcon } from "../components/AutomationIcons";
import { SpintaxAntiSpamTips } from "../components/SpintaxAntiSpamTips";
import { formatDateTimeId } from "../utils/automationHelpers";
import {
  connectThreadsAccountAction,
  deleteThreadsRuleAction,
  disconnectThreadsAccountAction,
  duplicateThreadsRuleAction,
  getThreadsPostsAction,
  hideThreadsReplyAction,
  retryFailedThreadsLogAction,
  saveThreadsRuleAction,
  simulateThreadsReplyAction,
  toggleThreadsRuleAction,
} from "@/app/actions/threadsAutomation";

interface ThreadsStudioSectionProps {
  activeAgent: any;
  rules: any[];
  logs: any[];
  stats: {
    totalReplies: number;
    keywordReplies: number;
    aiReplies: number;
    failedReplies: number;
    successRate: string;
  };
  quota: {
    quotaUsage: number;
    quotaTotal: number;
    replyQuotaUsage: number;
    replyQuotaTotal: number;
  };
  isAdmin: boolean;
  isProThreads: boolean;
  onBackToAgents: () => void;
  onMutate: () => Promise<any>;
  showToast: (type: "success" | "error" | "info", message: string) => void;
  onRenewAgent: (agent: any) => void;
  onRequestConfirm: (opts: {
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => Promise<void> | void;
  }) => void;
}

const DEFAULT_RULE_FORM = {
  id: "",
  name: "Auto Reply Komentar Threads",
  triggerType: "ALL_POSTS",
  specificPostId: "",
  specificPostText: "",
  mode: "HYBRID",
  keywords: "mau, info, link, minat, harga",
  keywordMatchStyle: "Contains",
  replyTemplatesText:
    "@{username} {Halo kak|Siap kak}, detail lengkap & aksesnya bisa langsung cek link di sini ya! 😊\n@{username} Makasih udah mampir! {Ini infonya ya kak|Langsung cek detailnya di sini ya}",
  replyCtaUrl: "",
  aiEnabled: true,
  aiPersona:
    "Kreator Threads yang ramah, nyambung diajak ngobrol, singkat, dan membantu pembaca tanpa terkesan kaku seperti robot.",
  aiProductContext:
    "Tuliskan info singkat tentang produk digital, promo, atau topik utas Anda agar jawaban AI tetap akurat dan tidak mengarang.",
  aiCtaLink: "",
  aiTone: "Ramah & Natural",
  aiModel: "openai/gpt-oss-120b",
  replyToLevel: "TOP_LEVEL",
  maxRepliesPerUser: 2,
  isActive: true,
};

export function ThreadsStudioSection({
  activeAgent,
  rules,
  logs,
  stats,
  quota,
  isAdmin,
  isProThreads,
  onBackToAgents,
  onMutate,
  showToast,
  onRenewAgent,
  onRequestConfirm,
}: ThreadsStudioSectionProps) {
  const [activeTab, setActiveTab] = useState<"koneksi" | "komentar" | "dashboard">("koneksi");
  const [isPending, startTransition] = useTransition();
  const [avatarError, setAvatarError] = useState(false);

  // Token Manual Modal (keeps Tab Koneksi Akun 1:1 clean like IG)
  const [isManualTokenModalOpen, setIsManualTokenModalOpen] = useState(false);
  const [manualToken, setManualToken] = useState("");

  // Rules list filter & dropdown (1:1 Komentar IG ke DM)
  const [filterStatus, setFilterStatus] = useState<"ALL" | "ACTIVE" | "INACTIVE">("ALL");
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeDropdownRuleId, setActiveDropdownRuleId] = useState<string | null>(null);
  const [detailRuleId, setDetailRuleId] = useState<string | null>(null);

  // Rule Studio Modal
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({ ...DEFAULT_RULE_FORM });
  const [threadsPosts, setThreadsPosts] = useState<any[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);

  // Simulator inside Rule Studio Modal
  const [simInput, setSimInput] = useState("Kak, cara dapetin materinya gimana ya?");
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<{
    replyMode: string;
    replyText: string;
    reason: string;
    modelUsed?: string;
  } | null>(null);

  // Dashboard 14d logs & pagination (1:1 InstagramDashboardTab)
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".threads-filter-dropdown")) {
        setIsFilterOpen(false);
      }
      if (!target.closest(".threads-rule-dropdown")) {
        setActiveDropdownRuleId(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const isLinked = Boolean(activeAgent?.isLinked);
  const isExpired = !isAdmin && !isProThreads && Boolean(activeAgent?.isExpired ?? !isProThreads);
  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhook/threads`
      : "https://www.ruangcreativemuslim.com/api/webhook/threads";

  const filteredRules = useMemo(() => {
    return (rules || []).filter((rule: any) => {
      if (filterStatus === "ACTIVE") return Boolean(rule.isActive);
      if (filterStatus === "INACTIVE") return !rule.isActive;
      return true;
    });
  }, [rules, filterStatus]);

  const detailRule = useMemo(
    () => (detailRuleId ? (rules || []).find((r: any) => r.id === detailRuleId) || null : null),
    [detailRuleId, rules]
  );

  const fourteenDaysAgoMs = useMemo(() => Date.now() - 14 * 24 * 60 * 60 * 1000, []);
  const recent14dLogs = useMemo(() => {
    return (logs || []).filter((l: any) => {
      const ts = l.createdAt ? new Date(l.createdAt).getTime() : Date.now();
      return ts >= fourteenDaysAgoMs;
    });
  }, [logs, fourteenDaysAgoMs]);

  const totalPages = Math.ceil(recent14dLogs.length / ITEMS_PER_PAGE) || 1;
  const startIndex = (currentPage - 1) * ITEMS_PER_PAGE;
  const endIndex = startIndex + ITEMS_PER_PAGE;
  const paginatedLogs = recent14dLogs.slice(startIndex, endIndex);

  useEffect(() => {
    if (currentPage > totalPages) {
      setCurrentPage(1);
    }
  }, [totalPages, currentPage]);

  const handleLoadPosts = async () => {
    if (!activeAgent?.id || !isLinked) return;
    setIsLoadingPosts(true);
    try {
      const res = await getThreadsPostsAction(15, activeAgent.id);
      if (res.success) {
        setThreadsPosts(res.posts || []);
        if ((res.posts || []).length === 0) {
          showToast("info", "Belum ada postingan utama Threads ditemukan.");
        }
      } else {
        showToast("error", res.error || "Gagal memuat postingan Threads.");
      }
    } finally {
      setIsLoadingPosts(false);
    }
  };

  const handleResync = () => {
    if (!activeAgent?.id) return;
    startTransition(async () => {
      const res = await connectThreadsAccountAction(undefined, activeAgent.id);
      if (res.success) {
        showToast("success", "Profil Threads berhasil disinkronkan ulang!");
        await onMutate();
      } else {
        showToast("error", res.error || "Gagal sinkronisasi profil Threads.");
      }
    });
  };

  const handleManualConnect = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!manualToken.trim()) {
      showToast("error", "Masukkan Access Token Threads terlebih dahulu.");
      return;
    }
    startTransition(async () => {
      const res = await connectThreadsAccountAction(manualToken.trim(), activeAgent?.id);
      if (res.success) {
        showToast("success", "Akun Threads berhasil terhubung!");
        setManualToken("");
        setIsManualTokenModalOpen(false);
        await onMutate();
      } else {
        showToast("error", res.error || "Token Threads tidak valid.");
      }
    });
  };

  const handleDisconnect = () => {
    if (!activeAgent?.id) return;
    onRequestConfirm({
      title: "Putuskan Koneksi Threads?",
      description: `Automasi komentar untuk @${
        activeAgent.username || "Threads"
      } akan dijeda. Slot tetap terkunci pada akun yang sama untuk keamanan.`,
      confirmText: "Ya, Putuskan",
      onConfirm: () => {
        startTransition(async () => {
          const res = await disconnectThreadsAccountAction(activeAgent.id);
          if (res.success) {
            showToast("success", "Koneksi Threads diputuskan.");
            await onMutate();
          } else {
            showToast("error", res.error || "Gagal memutuskan koneksi.");
          }
        });
      },
    });
  };

  const openNewRuleModal = () => {
    setRuleForm({ ...DEFAULT_RULE_FORM });
    setSimResult(null);
    setIsRuleModalOpen(true);
    if (isLinked && threadsPosts.length === 0) {
      handleLoadPosts();
    }
  };

  const openEditRuleModal = (rule: any) => {
    setRuleForm({
      id: rule.id,
      name: rule.name || "Aturan Threads",
      triggerType: rule.triggerType || "ALL_POSTS",
      specificPostId: rule.specificPostId || "",
      specificPostText: rule.specificPostText || "",
      mode: rule.mode || "HYBRID",
      keywords: Array.isArray(rule.keywords) ? rule.keywords.join(", ") : "",
      keywordMatchStyle: rule.keywordMatchStyle || "Contains",
      replyTemplatesText: Array.isArray(rule.replyTemplates)
        ? rule.replyTemplates.join("\n")
        : "",
      replyCtaUrl: rule.replyCtaUrl || "",
      aiEnabled: rule.aiEnabled ?? true,
      aiPersona: rule.aiPersona || DEFAULT_RULE_FORM.aiPersona,
      aiProductContext: rule.aiProductContext || DEFAULT_RULE_FORM.aiProductContext,
      aiCtaLink: rule.aiCtaLink || "",
      aiTone: rule.aiTone || "Ramah & Natural",
      aiModel: rule.aiModel || "openai/gpt-oss-120b",
      replyToLevel: rule.replyToLevel || "TOP_LEVEL",
      maxRepliesPerUser: rule.maxRepliesPerUser || 2,
      isActive: rule.isActive ?? true,
    });
    setSimResult(null);
    setIsRuleModalOpen(true);
    if (isLinked && threadsPosts.length === 0) {
      handleLoadPosts();
    }
  };

  const handleSaveRule = (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeAgent?.id) {
      showToast("error", "Akun Threads tidak valid.");
      return;
    }

    const keywordsArr = ruleForm.keywords
      .split(",")
      .map((k) => k.trim())
      .filter(Boolean);
    const templatesArr = ruleForm.replyTemplatesText
      .split("\n")
      .map((t) => t.trim())
      .filter(Boolean);

    if (ruleForm.mode === "KEYWORD_ONLY" && templatesArr.length === 0) {
      showToast("error", "Isi minimal 1 template balasan komentar untuk mode Keyword.");
      return;
    }

    startTransition(async () => {
      const res = await saveThreadsRuleAction({
        id: ruleForm.id || undefined,
        accountId: activeAgent.id,
        name: ruleForm.name,
        triggerType: ruleForm.triggerType,
        specificPostId: ruleForm.specificPostId || null,
        specificPostText: ruleForm.specificPostText || null,
        mode: ruleForm.mode,
        keywords: keywordsArr,
        keywordMatchStyle: ruleForm.keywordMatchStyle,
        replyTemplates: templatesArr,
        replyCtaUrl: ruleForm.replyCtaUrl || null,
        aiEnabled: ruleForm.mode === "KEYWORD_ONLY" ? false : ruleForm.aiEnabled,
        aiPersona: ruleForm.aiPersona,
        aiProductContext: ruleForm.aiProductContext,
        aiCtaLink: ruleForm.aiCtaLink || null,
        aiTone: ruleForm.aiTone,
        aiModel: ruleForm.aiModel,
        replyToLevel: ruleForm.replyToLevel,
        maxRepliesPerUser: Number(ruleForm.maxRepliesPerUser) || 2,
        isActive: ruleForm.isActive,
      });

      if (res.success) {
        showToast("success", ruleForm.id ? "Aturan Threads diperbarui!" : "Aturan Threads disimpan!");
        setIsRuleModalOpen(false);
        await onMutate();
      } else {
        showToast("error", res.error || "Gagal menyimpan aturan.");
      }
    });
  };

  const handleToggleRule = async (ruleId: string, currentActive: boolean) => {
    const res = await toggleThreadsRuleAction(ruleId, !currentActive);
    if (res.success) {
      showToast("success", !currentActive ? "Aturan diaktifkan kembali." : "Aturan dijeda.");
      await onMutate();
    } else {
      showToast("error", res.error || "Gagal mengubah status aturan.");
    }
  };

  const handleDuplicateRule = async (ruleId: string) => {
    const res = await duplicateThreadsRuleAction(ruleId);
    if (res.success) {
      showToast("success", "Salinan aturan Threads berhasil dibuat.");
      await onMutate();
    } else {
      showToast("error", res.error || "Gagal membuat salinan aturan.");
    }
  };

  const handleDeleteRule = (ruleId: string, ruleName: string) => {
    onRequestConfirm({
      title: "Hapus Aturan Threads?",
      description: `Yakin menghapus aturan "${ruleName}" beserta statistik terkaitnya?`,
      confirmText: "Hapus",
      onConfirm: async () => {
        const res = await deleteThreadsRuleAction(ruleId);
        if (res.success) {
          if (detailRuleId === ruleId) setDetailRuleId(null);
          showToast("success", "Aturan dihapus.");
          await onMutate();
        } else {
          showToast("error", res.error || "Gagal menghapus aturan.");
        }
      },
    });
  };

  const handleRunSimulation = async () => {
    if (!simInput.trim()) {
      showToast("error", "Masukkan contoh komentar terlebih dahulu.");
      return;
    }
    setSimLoading(true);
    try {
      const res = await simulateThreadsReplyAction({
        incomingText: simInput.trim(),
        fromUsername: "budi_threads",
        rootPostText: ruleForm.specificPostText || undefined,
        mode: ruleForm.mode,
        keywords: ruleForm.keywords
          .split(",")
          .map((k) => k.trim())
          .filter(Boolean),
        keywordMatchStyle: ruleForm.keywordMatchStyle,
        replyTemplates: ruleForm.replyTemplatesText
          .split("\n")
          .map((t) => t.trim())
          .filter(Boolean),
        replyCtaUrl: ruleForm.replyCtaUrl,
        aiEnabled: ruleForm.aiEnabled,
        aiPersona: ruleForm.aiPersona,
        aiProductContext: ruleForm.aiProductContext,
        aiCtaLink: ruleForm.aiCtaLink,
        aiTone: ruleForm.aiTone,
        aiModel: ruleForm.aiModel,
      });

      if (res.success) {
        setSimResult({
          replyMode: res.replyMode || "SKIPPED",
          replyText: res.replyText || "(Tidak dibalas)",
          reason: res.reason || "",
          modelUsed: res.modelUsed,
        });
      } else {
        showToast("error", res.error || "Simulasi gagal.");
      }
    } finally {
      setSimLoading(false);
    }
  };

  const threadsTabs = [
    { id: "koneksi", label: "Koneksi Akun" },
    { id: "komentar", label: "Komentar Threads" },
    { id: "dashboard", label: "Dashboard" },
  ] as const;

  // Format Connected Timestamp matching InstagramConnectionTab
  const formattedUpdated = (() => {
    const d =
      activeAgent?.updatedAt || activeAgent?.createdAt
        ? new Date(activeAgent.updatedAt || activeAgent.createdAt)
        : new Date();
    const yyyy = d.getFullYear();
    const mm = String(d.getMonth() + 1).padStart(2, "0");
    const dd = String(d.getDate()).padStart(2, "0");
    const hh = String(d.getHours()).padStart(2, "0");
    const min = String(d.getMinutes()).padStart(2, "0");
    return `${yyyy}-${mm}-${dd} ${hh}:${min}`;
  })();

  const agentDisplayName = activeAgent?.name || "Nama Agen";
  const threadsUsername = activeAgent?.username || "";
  const boundUser = activeAgent?.boundUsername;
  const isBound = Boolean(activeAgent?.boundThreadsUserId);

  return (
    <div className="animate-in fade-in duration-200">
      {/* Top Navigation & Active Agent Header (1:1 IG Automation) */}
      <div className="mb-6">
        <BackButton onClick={onBackToAgents} />
      </div>

      {/* Header Title (1:1 IG Automation) */}
      <h1 className="text-2xl md:text-3xl font-bold font-heading mb-8 md:mb-10 text-gray-900 dark:text-white">
        Threads Automation
      </h1>

      <div className="space-y-6">
        {/* Banner Peringatan Masa Aktif Berakhir */}
        {isExpired && (
          <div className="p-4 rounded-2xl bg-amber-50 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-amber-800 dark:text-amber-300">
            <div className="flex items-center gap-3">
              <AlertCircle className="w-5 h-5 text-amber-600 shrink-0" />
              <p className="text-xs sm:text-sm font-medium">
                Masa aktif Paket PRO Threads Anda telah berakhir. Balasan otomatis komentar saat ini dijeda.
              </p>
            </div>
            <button
              type="button"
              onClick={() => onRenewAgent(activeAgent)}
              className="px-4 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-bold text-xs shadow-sm shadow-orange-500/20 shrink-0 cursor-pointer self-start sm:self-auto transition-colors"
            >
              Perpanjang Sekarang
            </button>
          </div>
        )}

        {/* Horizontal Tabs Navigation (1:1 igTabs) */}
        <div className="flex items-center gap-2 overflow-x-auto pb-4 scrollbar-hide">
          {threadsTabs.map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-4 py-2 text-xs md:text-sm font-bold whitespace-nowrap transition-colors rounded-xl border cursor-pointer ${
                activeTab === tab.id
                  ? "border-orange-500/50 bg-orange-500/10 text-orange-600 dark:text-orange-400"
                  : "border-transparent text-gray-500 hover:text-gray-900 hover:bg-gray-100 dark:text-gray-400 dark:hover:text-white dark:hover:bg-[#1f2947]"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* TAB 1: KONEKSI AKUN (1:1 InstagramConnectionTab) */}
        {activeTab === "koneksi" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {isLinked ? (
              <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] p-5 sm:p-6 bg-white dark:bg-[#141B31] shadow-xs">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
                  {/* Left: Avatar + Account Info */}
                  <div className="flex items-start sm:items-center gap-3.5 sm:gap-4.5 min-w-0 flex-1">
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-gray-200 dark:border-[#2C3246] bg-gray-100 dark:bg-[#0A1128] overflow-hidden shrink-0 shadow-2xs">
                      {activeAgent?.profilePicUrl && !avatarError ? (
                        <img
                          src={activeAgent.profilePicUrl}
                          alt={threadsUsername || agentDisplayName}
                          referrerPolicy="no-referrer"
                          onError={() => setAvatarError(true)}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-rose-500 text-white font-bold text-base sm:text-lg">
                          {(threadsUsername || agentDisplayName).charAt(0).toUpperCase()}
                        </div>
                      )}
                    </div>

                    <div className="min-w-0 flex-1">
                      <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white leading-tight truncate">
                        {agentDisplayName}
                      </h2>
                      <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-normal leading-tight mt-1 truncate">
                        @{threadsUsername}
                      </div>
                      {activeAgent?.biography && (
                        <div className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-normal leading-tight mt-0.5 truncate">
                          {activeAgent.biography}
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Right: Status (top right) & Action Buttons (bottom right) */}
                  <div className="flex flex-col items-center md:items-end justify-between gap-3.5 sm:gap-4 shrink-0 md:self-stretch pt-3 md:pt-0 border-t border-gray-100 dark:border-[#2C3246] md:border-t-0">
                    <div className="w-full text-center md:text-right text-xs text-emerald-600 dark:text-emerald-400 font-medium">
                      Terhubung: {formattedUpdated}
                    </div>
                    <div className="flex items-center gap-2.5 w-full md:w-auto flex-wrap">
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={handleResync}
                        disabled={isPending}
                        isLoading={isPending}
                        className="flex-1 md:flex-initial"
                        title="Sinkronkan ulang data profil dari Meta Threads API"
                      >
                        <span className="truncate">Sinkronkan ulang</span>
                      </Button>
                      <Button
                        variant="danger"
                        size="md"
                        onClick={handleDisconnect}
                        disabled={isPending}
                        className="flex-1 md:flex-initial"
                        title="Putuskan koneksi akun ini"
                      >
                        <span className="truncate">Putuskan Koneksi</span>
                      </Button>
                    </div>
                  </div>
                </div>
              </div>
            ) : (
              <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] p-5 sm:p-6 bg-white dark:bg-[#141B31] shadow-xs">
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 sm:gap-6">
                  {/* Left: Threads Icon + Agent Info */}
                  <div className="flex items-start sm:items-center gap-3.5 sm:gap-4.5 min-w-0 flex-1">
                    <ThreadsIcon className="w-12 h-12 sm:w-14 sm:h-14 text-gray-800 dark:text-gray-200 shrink-0" />

                    <div className="min-w-0 flex-1">
                      <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white leading-tight truncate">
                        {agentDisplayName}
                      </h2>
                      <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 font-normal leading-relaxed mt-1">
                        {isBound ? (
                          <>
                            Agen ini terkunci permanen untuk akun{" "}
                            <strong className="text-gray-900 dark:text-white">
                              @{boundUser}
                            </strong>
                            . Silakan hubungkan kembali akun yang sama.
                          </>
                        ) : (
                          "Belum ada akun Threads terhubung, silahkan klik “Hubungkan Akun Threads” sekarang."
                        )}
                      </p>
                    </div>
                  </div>

                  {/* Right: Status (top right) & Action Buttons (bottom right) */}
                  <div className="flex flex-col items-center md:items-end justify-between gap-3.5 sm:gap-4 shrink-0 md:self-stretch pt-3 md:pt-0 border-t border-gray-100 dark:border-[#2C3246] md:border-t-0">
                    <div className="w-full text-center md:text-right text-xs text-gray-400 dark:text-gray-500 font-normal">
                      {isBound ? (
                        <span className="text-amber-600 dark:text-amber-400 font-semibold">
                          Terputus (Terkunci @{boundUser})
                        </span>
                      ) : (
                        "Belum Terhubung ke akun"
                      )}
                    </div>
                    <div className="flex items-center gap-2.5 w-full md:w-auto">
                      <Button
                        variant="secondary"
                        size="md"
                        onClick={() => setIsManualTokenModalOpen(true)}
                        disabled={isPending}
                        className="flex-1 md:flex-initial"
                        title="Hubungkan atau uji coba memakai Access Token Meta Threads"
                      >
                        <span>Token Manual</span>
                      </Button>
                      <a
                        href={`/api/auth/threads/login?agentId=${encodeURIComponent(
                          activeAgent?.id || ""
                        )}`}
                        className="inline-flex items-center justify-center rounded-xl font-bold transition-all text-xs sm:text-sm px-4 py-2.5 bg-[#f97316] hover:bg-[#ea580c] text-white shadow-sm shadow-orange-500/20 flex-1 md:flex-initial whitespace-nowrap"
                        title={
                          isBound
                            ? `Hubungkan kembali akun @${boundUser}`
                            : "Hubungkan akun Threads Anda secara resmi via Meta"
                        }
                      >
                        <span>
                          {isBound
                            ? `Hubungkan Kembali @${boundUser}`
                            : "Hubungkan Akun Threads"}
                        </span>
                      </a>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
        )}

        {/* TAB 2: KOMENTAR THREADS (1:1 Komentar IG ke DM, Paling Simpel Tanpa Sub-Tab) */}
        {activeTab === "komentar" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Header & Actions Card (1:1 RuangAutomationClient lines 2228-2317) */}
            <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border border-gray-200 dark:border-[#2C3246] rounded-2xl p-6 bg-white dark:bg-[#141B31] shadow-sm">
              <div className="mb-2 md:mb-0">
                <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-1">
                  Komentar Threads
                </h2>
                <p className="text-sm text-gray-500 dark:text-gray-400">
                  Secara otomatis membalas komentar audiens pada utas Threads Anda via kata kunci cepat dan Groq AI.
                </p>
              </div>

              <div className="flex items-center gap-2 mt-2 md:mt-0 w-full md:w-auto self-start sm:self-auto shrink-0">
                {/* Filter Dropdown */}
                <div className="relative threads-filter-dropdown">
                  <button
                    type="button"
                    onClick={() => setIsFilterOpen(!isFilterOpen)}
                    className={`px-3.5 py-2.5 rounded-lg border text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
                      filterStatus !== "ALL"
                        ? "border-orange-500 bg-orange-500/10 text-orange-600 dark:text-orange-400"
                        : "border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-[#1f2947]"
                    }`}
                  >
                    <Filter className="w-4 h-4" />
                    <span>Filter</span>
                    {filterStatus !== "ALL" && (
                      <span className="w-1.5 h-1.5 rounded-full bg-emerald-400" />
                    )}
                  </button>

                  {isFilterOpen && (
                    <div className="absolute right-0 mt-2 w-48 rounded-2xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] shadow-2xl py-2 z-30 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-4 py-1.5 text-[10px] font-bold uppercase tracking-wider text-gray-400">
                        Status Aturan
                      </div>
                      {(
                        [
                          { value: "ALL", label: "Semua Status" },
                          { value: "ACTIVE", label: "Berjalan (Aktif)" },
                          { value: "INACTIVE", label: "Nonaktif" },
                        ] as const
                      ).map((opt) => (
                        <button
                          key={opt.value}
                          type="button"
                          onClick={() => {
                            setFilterStatus(opt.value);
                            setIsFilterOpen(false);
                          }}
                          className={`w-full px-4 py-2 text-left text-xs font-medium flex items-center justify-between cursor-pointer transition-colors ${
                            filterStatus === opt.value
                              ? "bg-orange-50 dark:bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold"
                              : "text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
                          }`}
                        >
                          {opt.label}
                          {filterStatus === opt.value && (
                            <Check className="w-3.5 h-3.5 text-orange-600 dark:text-orange-400 stroke-[2.5]" />
                          )}
                        </button>
                      ))}
                    </div>
                  )}
                </div>

                {/* Buat Automation Button */}
                <button
                  type="button"
                  onClick={openNewRuleModal}
                  className="justify-center bg-[#f97316] hover:bg-[#ea580c] dark:bg-[#f97316] dark:hover:bg-[#fb923c] text-white px-4 py-2.5 rounded-lg text-xs sm:text-sm font-bold shadow-sm shadow-orange-500/20 transition-all flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
                >
                  <Plus className="w-4 h-4" />
                  Buat Automation
                </button>
              </div>
            </div>

            {/* Rules List or Empty State (1:1 PostAutomationSection) */}
            {filteredRules.length === 0 ? (
              <div className="text-center py-16 px-4 border-2 border-dashed border-gray-200 dark:border-[#2C3246] rounded-2xl space-y-4 bg-white dark:bg-[#141B31]">
                <div className="w-14 h-14 mx-auto rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
                  <Bot className="w-7 h-7" />
                </div>
                <div className="space-y-1">
                  <h4 className="font-bold text-gray-900 dark:text-white">
                    {filterStatus !== "ALL"
                      ? "Tidak ada aturan yang sesuai filter"
                      : "Belum Ada Komentar Threads"}
                  </h4>
                  <p className="text-sm text-gray-500 max-w-md mx-auto">
                    Buat aturan automasi komentar pertama Anda agar sistem membalas komentar di utas Threads secara instan via kata kunci dan Groq AI.
                  </p>
                </div>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                {filteredRules.map((rule: any) => {
                  const keywordList = Array.isArray(rule.keywords) ? rule.keywords : [];
                  const ruleLogs = (logs || []).filter((l: any) => l.ruleId === rule.id);
                  const sentCount = ruleLogs.filter((l: any) => l.status === "SENT").length;
                  const keywordSentCount = ruleLogs.filter(
                    (l: any) => l.status === "SENT" && l.replyMode === "KEYWORD"
                  ).length;
                  const aiSentCount = ruleLogs.filter(
                    (l: any) => l.status === "SENT" && l.replyMode === "AI"
                  ).length;
                  const failedCount = ruleLogs.filter((l: any) => l.status === "FAILED").length;
                  const isDropdownOpen = activeDropdownRuleId === rule.id;

                  return (
                    <div
                      key={rule.id}
                      className="flex flex-row items-stretch w-full hover:border-rn-accent dark:hover:border-rn-accent/50 hover:shadow-xl hover:-translate-y-1.5 hover:shadow-gray-200 dark:hover:shadow-black/50 transition-all duration-300 border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] rounded-2xl relative p-3 sm:p-5 gap-3.5 sm:gap-5"
                    >
                      {/* Sisi Kiri: Cover 4:5 Ramping (1:1 PostRuleCard) */}
                      <div className="w-[105px] sm:w-[125px] aspect-[4/5] shrink-0 relative overflow-hidden bg-gray-200/80 dark:bg-white/10 rounded-xl sm:rounded-2xl shadow-2xs self-start">
                        <div className="w-full h-full relative flex flex-col items-center justify-center p-2.5 text-center overflow-hidden">
                          {!isLinked ? (
                            <div className="text-gray-500 dark:text-gray-400 font-semibold text-xs sm:text-sm">
                              Terputus
                            </div>
                          ) : rule.triggerType === "SPECIFIC_POST" ? (
                            <div className="space-y-1.5">
                              <ThreadsIcon className="w-5 h-5 mx-auto text-gray-500 dark:text-gray-400" />
                              <div className="text-gray-600 dark:text-gray-300 font-semibold text-[11px] sm:text-xs leading-snug line-clamp-4">
                                {rule.specificPostText || "Postingan Tertentu"}
                              </div>
                            </div>
                          ) : (
                            <div className="space-y-1.5">
                              <ThreadsIcon className="w-6 h-6 mx-auto text-gray-500 dark:text-gray-400" />
                              <div className="text-gray-500 dark:text-gray-400 font-semibold text-xs sm:text-sm leading-tight">
                                Semua Utas
                              </div>
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Sisi Kanan: Konten Informasi */}
                      <div className="flex flex-col flex-1 min-w-0 justify-between">
                        <div className="space-y-2 sm:space-y-2.5">
                          {/* Baris 1: Judul, Badge Mode & Menu Titik Tiga */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 flex-1 min-w-0">
                              <h3
                                className="text-base sm:text-lg font-bold leading-tight tracking-tight text-gray-900 dark:text-white line-clamp-1 truncate"
                                title={rule.name}
                              >
                                {rule.name}
                              </h3>
                              <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-orange-500/10 text-orange-600 dark:text-orange-400 border border-orange-500/20 shrink-0 uppercase">
                                {rule.mode === "AI_ONLY"
                                  ? "AI"
                                  : rule.mode === "KEYWORD_ONLY"
                                  ? "KEYWORD"
                                  : "HYBRID"}
                              </span>
                            </div>

                            {/* Menu Titik Tiga Vertikal */}
                            <div className="relative threads-rule-dropdown shrink-0 ml-1">
                              <button
                                type="button"
                                onClick={() =>
                                  setActiveDropdownRuleId(isDropdownOpen ? null : rule.id)
                                }
                                className="w-7 h-7 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                                title="Opsi Aturan"
                              >
                                <MoreVertical className="w-4 h-4" />
                              </button>

                              {isDropdownOpen && (
                                <div className="absolute right-0 mt-1 w-40 rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] shadow-xl py-1 z-30 animate-in fade-in zoom-in-95 duration-150">
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveDropdownRuleId(null);
                                      handleToggleRule(rule.id, Boolean(rule.isActive));
                                    }}
                                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer"
                                  >
                                    {rule.isActive ? (
                                      <>
                                        <Pause className="w-3.5 h-3.5 text-gray-600 dark:text-gray-400" />
                                        <span>Jeda</span>
                                      </>
                                    ) : (
                                      <>
                                        <Play className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                        <span>Lanjutkan</span>
                                      </>
                                    )}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveDropdownRuleId(null);
                                      handleDuplicateRule(rule.id);
                                    }}
                                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer"
                                  >
                                    <Copy className="w-3.5 h-3.5 text-gray-600 dark:text-gray-400" />
                                    <span>Buat Salinan</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveDropdownRuleId(null);
                                      openEditRuleModal(rule);
                                    }}
                                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5 flex items-center gap-2.5 transition-colors cursor-pointer"
                                  >
                                    <Pencil className="w-3.5 h-3.5 text-gray-600 dark:text-gray-400" />
                                    <span>Edit</span>
                                  </button>

                                  <button
                                    type="button"
                                    onClick={() => {
                                      setActiveDropdownRuleId(null);
                                      handleDeleteRule(rule.id, rule.name);
                                    }}
                                    className="w-full px-3.5 py-2 text-left text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 flex items-center gap-2.5 transition-colors border-t border-gray-100 dark:border-[#2C3246] cursor-pointer"
                                  >
                                    <Trash2 className="w-3.5 h-3.5 text-rose-500" />
                                    <span>Hapus</span>
                                  </button>
                                </div>
                              )}
                            </div>
                          </div>

                          {/* Baris 2: Status Dot */}
                          <div className="flex items-center gap-2 leading-none">
                            {!isLinked ? (
                              <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-gray-400 dark:text-gray-500">
                                <span className="w-2 h-2 rounded-full bg-gray-400" />
                                Terputus
                              </span>
                            ) : rule.isActive ? (
                              <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-emerald-600 dark:text-emerald-400">
                                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                                Aktif
                              </span>
                            ) : (
                              <span className="flex items-center gap-1.5 text-xs sm:text-sm font-medium text-amber-500 dark:text-amber-400">
                                <span className="w-2 h-2 rounded-full bg-amber-500" />
                                Dijeda
                              </span>
                            )}
                          </div>

                          {/* Baris 3: 4 Metrics Columns (1:1 PostRuleCard) */}
                          <div className="grid grid-cols-4 gap-2 sm:gap-3 max-w-sm pt-0.5">
                            <div>
                              <span className="text-[10px] sm:text-[11px] text-gray-400 block font-normal leading-tight mb-1">
                                Terkirim
                              </span>
                              <span
                                className={`text-sm sm:text-base font-bold block leading-none ${
                                  isLinked
                                    ? "text-orange-600 dark:text-orange-500"
                                    : "text-gray-600 dark:text-gray-400"
                                }`}
                              >
                                {sentCount}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] sm:text-[11px] text-gray-400 block font-normal leading-tight mb-1">
                                Keyword
                              </span>
                              <span
                                className={`text-sm sm:text-base font-bold block leading-none ${
                                  isLinked
                                    ? "text-orange-600 dark:text-orange-500"
                                    : "text-gray-600 dark:text-gray-400"
                                }`}
                              >
                                {keywordSentCount}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] sm:text-[11px] text-gray-400 block font-normal leading-tight mb-1">
                                AI Reply
                              </span>
                              <span
                                className={`text-sm sm:text-base font-bold block leading-none ${
                                  isLinked
                                    ? "text-orange-600 dark:text-orange-500"
                                    : "text-gray-600 dark:text-gray-400"
                                }`}
                              >
                                {aiSentCount}
                              </span>
                            </div>
                            <div>
                              <span className="text-[10px] sm:text-[11px] text-gray-400 block font-normal leading-tight mb-1">
                                Gagal
                              </span>
                              <span
                                className={`text-sm sm:text-base font-bold block leading-none ${
                                  isLinked
                                    ? "text-orange-600 dark:text-orange-500"
                                    : "text-gray-600 dark:text-gray-400"
                                }`}
                              >
                                {failedCount}
                              </span>
                            </div>
                          </div>

                          {/* Baris 4: Kata Pemicu */}
                          <div>
                            <span className="text-[10px] sm:text-[11px] text-gray-400 block font-normal mb-1">
                              Kata Pemicu
                            </span>
                            <div className="flex items-center gap-1.5 flex-wrap">
                              {rule.mode === "AI_ONLY" || keywordList.length === 0 ? (
                                <span
                                  className={`font-bold uppercase text-[10px] sm:text-[11px] px-2 py-0.5 rounded-sm tracking-wide ${
                                    isLinked ? "bg-[#ff5500] text-white" : "bg-[#6b7280] text-white"
                                  }`}
                                >
                                  {rule.mode === "AI_ONLY" ? "AI SEMUA KOMENTAR" : "SEMUA KATA"}
                                </span>
                              ) : (
                                keywordList.slice(0, 6).map((kw: string, idx: number) => (
                                  <span
                                    key={idx}
                                    className={`font-bold uppercase text-[10px] sm:text-[11px] px-2 py-0.5 rounded-sm tracking-wide ${
                                      isLinked ? "bg-[#ff5500] text-white" : "bg-[#6b7280] text-white"
                                    }`}
                                  >
                                    {kw}
                                  </span>
                                ))
                              )}
                            </div>
                          </div>
                        </div>

                        {/* Baris 5: Action Buttons (Bawah Kanan - 1:1 PostRuleCard) */}
                        <div className="flex items-center justify-end gap-2 sm:gap-2.5 pt-3 mt-auto">
                          {rule.triggerType === "SPECIFIC_POST" && threadsUsername && (
                            <button
                              type="button"
                              onClick={() => {
                                window.open(
                                  `https://www.threads.net/@${threadsUsername.replace(/^@/, "")}`,
                                  "_blank"
                                );
                              }}
                              className="px-3 sm:px-3.5 py-1.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold dark:bg-[#141B31] dark:hover:bg-[#1f2947] dark:border-[#2C3246] dark:text-gray-200 text-xs whitespace-nowrap transition-all shadow-xs active:scale-[0.98] cursor-pointer shrink-0"
                            >
                              Lihat Postingan
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={() => setDetailRuleId(rule.id)}
                            className="px-3.5 sm:px-4 py-1.5 rounded-xl bg-white hover:bg-gray-50 border border-gray-200 text-gray-700 font-bold dark:bg-[#141B31] dark:hover:bg-[#1f2947] dark:border-[#2C3246] dark:text-gray-200 text-xs whitespace-nowrap transition-all shadow-xs active:scale-[0.98] cursor-pointer shrink-0"
                          >
                            Detail
                          </button>
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}

        {/* TAB 3: DASHBOARD (1:1 InstagramDashboardTab) */}
        {activeTab === "dashboard" && (
          <div className="space-y-6 animate-in fade-in duration-200">
            {/* Summary Metric Cards (1:1 InstagramDashboardTab) */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
              {/* Card 1: Komentar Terjawab */}
              <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 bg-white dark:bg-[#141B31] space-y-2">
                <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 gap-1.5 sm:gap-2">
                  <span
                    className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider line-clamp-1"
                    title="Komentar Terjawab"
                  >
                    Komentar Terjawab
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                    <MessageSquare className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black font-heading text-gray-900 dark:text-white">
                  {(stats?.totalReplies || 0).toLocaleString("id-ID")}
                </div>
                <p className="text-[11px] text-gray-400">
                  {stats?.keywordReplies || 0} Keyword · {stats?.aiReplies || 0} AI Reply
                </p>
              </div>

              {/* Card 2: Balasan AI Smart Reply */}
              <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 bg-white dark:bg-[#141B31] space-y-2">
                <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 gap-1.5 sm:gap-2">
                  <span
                    className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider line-clamp-1"
                    title="AI Smart Reply"
                  >
                    AI Smart Reply
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                    <Send className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black font-heading text-gray-900 dark:text-white">
                  {(stats?.aiReplies || 0).toLocaleString("id-ID")}
                </div>
                <p className="text-[11px] text-gray-400">Dijawab otomatis Groq AI</p>
              </div>

              {/* Card 3: Threads Automation Rules */}
              <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 bg-white dark:bg-[#141B31] space-y-2">
                <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 gap-1.5 sm:gap-2">
                  <span
                    className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider line-clamp-1"
                    title="Threads Automation"
                  >
                    Threads Automation
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-blue-500/10 text-blue-500 flex items-center justify-center shrink-0">
                    <Bot className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black font-heading text-gray-900 dark:text-white">
                  {rules.length}
                </div>
                <p className="text-[11px] text-emerald-500 font-semibold">
                  {rules.filter((r: any) => r.isActive).length} Aktif berjalan
                </p>
              </div>

              {/* Card 4: Tingkat Sukses */}
              <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 bg-white dark:bg-[#141B31] space-y-2">
                <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 gap-1.5 sm:gap-2">
                  <span
                    className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider line-clamp-1"
                    title="Tingkat Sukses"
                  >
                    Tingkat Sukses
                  </span>
                  <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                    <TrendingUp className="w-4 h-4" />
                  </div>
                </div>
                <div className="text-2xl sm:text-3xl font-black font-heading text-gray-900 dark:text-white">
                  {stats?.successRate || "100%"}
                </div>
                <p className="text-[11px] text-gray-400">
                  Kuota 24j: {quota.replyQuotaUsage}/{quota.replyQuotaTotal}
                </p>
              </div>
            </div>

            {/* LOG KOMENTAR (14 HARI TERAKHIR) DENGAN TABEL LENGKAP & PAGINASI (1:1 InstagramDashboardTab) */}
            <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-5 sm:p-6 bg-white dark:bg-[#141B31] space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                <div>
                  <h4 className="font-bold text-sm sm:text-base text-gray-900 dark:text-white flex items-center gap-2">
                    <MessageSquare className="w-4 h-4 text-orange-500" /> Log Komentar
                  </h4>
                  <p className="text-xs text-gray-500 dark:text-gray-400">
                    Log ini menampilkan komentar Threads dari 14 hari terakhir yang memicu otomatisasi
                  </p>
                </div>
                <div className="flex items-center gap-2 self-start sm:self-auto">
                  <span className="text-xs font-bold px-2.5 py-1 rounded-lg bg-orange-500/10 text-orange-600 dark:text-orange-400">
                    {recent14dLogs.length} Log (14 Hari Terakhir)
                  </span>
                  <button
                    type="button"
                    onClick={() => onMutate()}
                    className="p-1.5 rounded-lg border border-gray-200 dark:border-[#2C3246] hover:bg-gray-50 dark:hover:bg-[#1f2947] text-gray-600 dark:text-gray-300 transition-colors cursor-pointer"
                    title="Muat ulang log"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>

              {recent14dLogs.length === 0 ? (
                <div className="py-10 text-center text-xs text-gray-400 border border-dashed border-gray-200 dark:border-[#2C3246] rounded-xl">
                  Belum ada komentar dalam 14 hari terakhir yang memicu otomatisasi.
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="overflow-x-auto border border-gray-200 dark:border-[#2C3246] rounded-xl">
                    <table className="w-full text-left border-collapse text-xs">
                      <thead>
                        <tr className="bg-gray-50 dark:bg-[#141B31] border-b border-gray-200 dark:border-[#2C3246] text-[11px] font-bold text-gray-500 dark:text-gray-400 uppercase tracking-wider">
                          <th className="py-3 px-4">Komentar</th>
                          <th className="py-3 px-4">Balasan Komentar</th>
                          <th className="py-3 px-4">Status</th>
                          <th className="py-3 px-4">Diproses pada</th>
                          <th className="py-3 px-4 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100 dark:divide-white/5">
                        {paginatedLogs.map((log: any) => {
                          const isSent = log.status === "SENT";
                          const isFailed = log.status === "FAILED";
                          const processedAtStr = formatDateTimeId(log.createdAt);

                          return (
                            <tr
                              key={log.id}
                              className="hover:bg-gray-50/70 dark:hover:bg-white/[0.02] transition-colors"
                            >
                              <td className="py-3 px-4 max-w-[260px]">
                                <div className="flex items-center gap-1.5 flex-wrap">
                                  <span className="font-bold text-gray-900 dark:text-white">
                                    @{String(log.fromUsername || "user").replace(/^@/, "")}
                                  </span>
                                  <span className="px-1.5 py-0.5 rounded bg-gray-100 dark:bg-white/10 text-[10px] font-bold text-gray-600 dark:text-gray-300">
                                    {log.replyMode}
                                  </span>
                                </div>
                                <div className="text-gray-600 dark:text-gray-300 mt-0.5 break-words">
                                  &quot;{log.incomingText || "-"}&quot;
                                </div>
                                {log.rule?.name && (
                                  <div className="text-[10px] text-gray-400 mt-0.5">
                                    Aturan: {log.rule.name}
                                  </div>
                                )}
                              </td>

                              <td className="py-3 px-4 max-w-[280px]">
                                {log.outgoingText ? (
                                  <div className="text-gray-700 dark:text-gray-200 break-words">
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
                                {processedAtStr}
                              </td>

                              <td className="py-3 px-4 text-right whitespace-nowrap">
                                <div className="inline-flex items-center gap-1.5">
                                  {isFailed && (
                                    <button
                                      type="button"
                                      onClick={async () => {
                                        const res = await retryFailedThreadsLogAction(log.id);
                                        if (res.success) {
                                          showToast("success", "Balasan Threads berhasil dikirim ulang!");
                                          await onMutate();
                                        } else {
                                          showToast("error", res.error || "Retry gagal.");
                                        }
                                      }}
                                      className="px-2.5 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-bold cursor-pointer"
                                    >
                                      Kirim Ulang
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={async () => {
                                      const res = await hideThreadsReplyAction(log.id, !log.isHidden);
                                      if (res.success) {
                                        showToast(
                                          "success",
                                          log.isHidden
                                            ? "Komentar ditampilkan kembali."
                                            : "Komentar disembunyikan di Threads."
                                        );
                                        await onMutate();
                                      } else {
                                        showToast("error", res.error || "Gagal memoderasi.");
                                      }
                                    }}
                                    className="px-2.5 py-1 rounded-lg border border-gray-200 dark:border-[#2C3246] hover:bg-gray-50 dark:hover:bg-[#1f2947] text-gray-600 dark:text-gray-300 text-[11px] font-semibold inline-flex items-center gap-1 cursor-pointer"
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
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Controls (1:1 InstagramDashboardTab) */}
                  {totalPages > 1 && (
                    <div className="flex flex-col sm:flex-row items-center justify-between gap-3 pt-3 border-t border-gray-100 dark:border-[#2C3246] text-xs text-gray-500">
                      <div className="text-xs text-gray-500 dark:text-gray-400">
                        Menampilkan{" "}
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {startIndex + 1}
                        </span>
                        –
                        <span className="font-semibold text-gray-900 dark:text-white">
                          {Math.min(endIndex, recent14dLogs.length)}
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
                          disabled={currentPage === 1}
                          onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                          className="h-8 px-2.5 sm:px-3 rounded-lg border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:bg-gray-50 dark:hover:bg-[#1f2947] text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <ChevronLeft className="w-3.5 h-3.5" />
                          <span className="hidden sm:inline">Prev</span>
                        </button>

                        <div className="flex items-center gap-1">
                          {Array.from({ length: totalPages }, (_, i) => i + 1)
                            .filter(
                              (page) =>
                                page === 1 ||
                                page === totalPages ||
                                Math.abs(page - currentPage) <= 1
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
                                    onClick={() => setCurrentPage(page)}
                                    className={`w-8 h-8 shrink-0 flex items-center justify-center rounded-lg text-xs font-bold transition-colors cursor-pointer ${
                                      currentPage === page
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
                          disabled={currentPage === totalPages}
                          onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                          className="h-8 px-2.5 sm:px-3 rounded-lg border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] hover:bg-gray-50 dark:hover:bg-[#1f2947] text-gray-700 dark:text-gray-300 disabled:opacity-40 disabled:cursor-not-allowed transition-colors text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow-2xs"
                        >
                          <span className="hidden sm:inline">Next</span>
                          <ChevronRight className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>

      {/* MODAL: TOKEN MANUAL & WEBHOOK HELPER */}
      <Modal
        isOpen={isManualTokenModalOpen}
        onClose={() => setIsManualTokenModalOpen(false)}
        title="Hubungkan via Token Manual"
        description="Gunakan User Token dari Meta App Dashboard → Access the Threads API."
        icon={
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <KeyRound className="w-5 h-5" />
          </div>
        }
      >
        <form onSubmit={handleManualConnect} className="space-y-4">
          <div className="space-y-1.5">
            <label className="block text-xs font-bold text-gray-700 dark:text-gray-200">
              Threads User Access Token
            </label>
            <input
              type="password"
              value={manualToken}
              onChange={(e) => setManualToken(e.target.value)}
              placeholder="THAA... (tempel access token Threads)"
              className="w-full rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246] px-3.5 py-2.5 text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
            />
          </div>

          <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246] space-y-2">
            <div className="flex items-center justify-between text-[11px] font-bold text-gray-700 dark:text-gray-200">
              <span>Callback URL Webhook Meta</span>
              <Link
                href="/pengaturan?tab=api"
                className="text-orange-500 hover:underline font-semibold"
              >
                Atur Groq API Key →
              </Link>
            </div>
            <div className="flex items-center gap-2">
              <code className="text-[11px] text-gray-600 dark:text-gray-300 truncate flex-1 font-mono">
                {webhookUrl}
              </code>
              <button
                type="button"
                onClick={() => {
                  navigator.clipboard?.writeText(webhookUrl);
                  showToast("success", "URL Webhook Threads disalin!");
                }}
                className="p-1.5 rounded-lg border border-gray-200 dark:border-[#2C3246] hover:bg-gray-100 dark:hover:bg-[#1f2947] text-gray-500 dark:text-gray-300 cursor-pointer shrink-0"
                title="Salin URL Webhook"
              >
                <Copy className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-[#2C3246]/60">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsManualTokenModalOpen(false)}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isPending || !manualToken.trim()}
              isLoading={isPending}
            >
              Simpan & Hubungkan
            </Button>
          </div>
        </form>
      </Modal>

      {/* MODAL: DETAIL ATURAN THREADS (1:1 Detail Button) */}
      <Modal
        isOpen={Boolean(detailRule)}
        onClose={() => setDetailRuleId(null)}
        maxWidth="2xl"
        title={detailRule?.name || "Detail Aturan Threads"}
        description={`${detailRule?.triggerType === "SPECIFIC_POST" ? "Utas Tertentu" : "Semua Utas"} · Mode ${detailRule?.mode || "HYBRID"}`}
      >
        {detailRule && (() => {
          const ruleLogs = (logs || []).filter((l: any) => l.ruleId === detailRule.id);
          return (
            <div className="space-y-4">
              <div className="grid grid-cols-4 gap-3">
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246]">
                  <div className="text-[11px] text-gray-400">Terkirim</div>
                  <div className="text-lg font-bold text-orange-500">
                    {ruleLogs.filter((l: any) => l.status === "SENT").length}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246]">
                  <div className="text-[11px] text-gray-400">Keyword</div>
                  <div className="text-lg font-bold text-gray-900 dark:text-white">
                    {ruleLogs.filter((l: any) => l.status === "SENT" && l.replyMode === "KEYWORD").length}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246]">
                  <div className="text-[11px] text-gray-400">AI Reply</div>
                  <div className="text-lg font-bold text-emerald-500">
                    {ruleLogs.filter((l: any) => l.status === "SENT" && l.replyMode === "AI").length}
                  </div>
                </div>
                <div className="p-3 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246]">
                  <div className="text-[11px] text-gray-400">Gagal</div>
                  <div className="text-lg font-bold text-rose-500">
                    {ruleLogs.filter((l: any) => l.status === "FAILED").length}
                  </div>
                </div>
              </div>

              {detailRule.aiProductContext && detailRule.mode !== "KEYWORD_ONLY" && (
                <div className="p-3.5 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246] space-y-1">
                  <div className="text-xs font-bold text-gray-900 dark:text-white">
                    Konteks Knowledge Base AI ({detailRule.aiModel})
                  </div>
                  <p className="text-xs text-gray-500 dark:text-gray-400 whitespace-pre-wrap">
                    {detailRule.aiProductContext}
                  </p>
                </div>
              )}

              <div className="space-y-2 max-h-56 overflow-y-auto custom-scrollbar">
                <div className="text-xs font-bold text-gray-700 dark:text-gray-200">
                  Log Terbaru Aturan Ini
                </div>
                {ruleLogs.length === 0 ? (
                  <p className="text-xs text-gray-400 py-4 text-center border border-dashed border-gray-200 dark:border-[#2C3246] rounded-xl">
                    Belum ada log komentar untuk aturan ini.
                  </p>
                ) : (
                  ruleLogs.slice(0, 10).map((l: any) => (
                    <div
                      key={l.id}
                      className="p-3 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs space-y-1"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-bold text-gray-900 dark:text-white">
                          @{l.fromUsername} · {l.replyMode}
                        </span>
                        <span
                          className={
                            l.status === "SENT"
                              ? "text-emerald-500 font-bold"
                              : "text-rose-500 font-bold"
                          }
                        >
                          {l.status}
                        </span>
                      </div>
                      <p className="text-gray-500">“{l.incomingText}”</p>
                      {l.outgoingText && (
                        <p className="text-gray-800 dark:text-gray-200">↳ {l.outgoingText}</p>
                      )}
                    </div>
                  ))
                )}
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-[#2C3246]">
                <Button variant="secondary" size="sm" onClick={() => setDetailRuleId(null)}>
                  Tutup
                </Button>
                <Button
                  variant="primary"
                  size="sm"
                  onClick={() => {
                    const target = detailRule;
                    setDetailRuleId(null);
                    openEditRuleModal(target);
                  }}
                  icon={<Pencil className="w-3.5 h-3.5" />}
                >
                  Edit Aturan
                </Button>
              </div>
            </div>
          );
        })()}
      </Modal>

      {/* RULE STUDIO & LIVE SIMULATOR MODAL */}
      <Modal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        maxWidth="3xl"
        title={ruleForm.id ? "Edit Aturan Threads" : "Buat Automation Threads"}
        description="Gabungkan kata kunci instan dengan AI Smart Reply Groq (maks 500 karakter)."
        icon={
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <ThreadsIcon className="w-5 h-5" />
          </div>
        }
      >
        <form onSubmit={handleSaveRule} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="block text-xs font-bold text-gray-700 dark:text-gray-200">
                Nama Aturan
              </label>
              <input
                type="text"
                required
                value={ruleForm.name}
                onChange={(e) => setRuleForm((p) => ({ ...p, name: e.target.value }))}
                className="w-full rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246] px-3.5 py-2 text-xs sm:text-sm font-medium text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
              />
            </div>

            <CustomSelect
              label="Mode Balasan"
              value={ruleForm.mode}
              onChange={(val) => setRuleForm((p) => ({ ...p, mode: val }))}
              options={[
                { value: "HYBRID", label: "Hybrid: Keyword Dulu -> Sisanya AI (Rekomendasi)" },
                { value: "AI_ONLY", label: "AI Smart Reply Penuh (Semua Komentar)" },
                { value: "KEYWORD_ONLY", label: "Hanya Keyword + Spintax Template" },
              ]}
              size="sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <CustomSelect
              label="Target Postingan Threads"
              value={ruleForm.triggerType}
              onChange={(val) => setRuleForm((p) => ({ ...p, triggerType: val }))}
              options={[
                { value: "ALL_POSTS", label: "Semua Postingan Utas (All Posts)" },
                { value: "SPECIFIC_POST", label: "Postingan Utas Tertentu" },
              ]}
              size="sm"
            />

            <CustomSelect
              label="Kedalaman Komentar"
              value={ruleForm.replyToLevel}
              onChange={(val) => setRuleForm((p) => ({ ...p, replyToLevel: val }))}
              options={[
                { value: "TOP_LEVEL", label: "Komentar Utama Saja (Anti-Loop)" },
                { value: "ALL_LEVELS", label: "Semua Balasan (Termasuk Sub-Reply)" },
              ]}
              size="sm"
            />
          </div>

          {ruleForm.triggerType === "SPECIFIC_POST" && (
            <div className="rounded-xl border border-dashed border-gray-300 dark:border-[#2C3246] p-4 bg-gray-50/70 dark:bg-[#0A1128] space-y-3">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  Pilih Postingan Threads Anda
                </span>
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleLoadPosts}
                  disabled={!isLinked || isLoadingPosts}
                >
                  {isLoadingPosts ? "Memuat..." : "Muat Postingan Terbaru"}
                </Button>
              </div>

              {threadsPosts.length > 0 && (
                <div className="grid grid-cols-1 gap-2 max-h-40 overflow-y-auto custom-scrollbar">
                  {threadsPosts.map((post) => (
                    <button
                      key={post.id}
                      type="button"
                      onClick={() =>
                        setRuleForm((p) => ({
                          ...p,
                          specificPostId: post.id,
                          specificPostText: post.text || p.specificPostText,
                        }))
                      }
                      className={`text-left p-2.5 rounded-xl border text-xs transition-all cursor-pointer ${
                        ruleForm.specificPostId === post.id
                          ? "bg-orange-500/10 border-orange-500 font-bold text-gray-900 dark:text-white"
                          : "bg-white dark:bg-[#141B31] border-gray-200 dark:border-[#2C3246] text-gray-700 dark:text-gray-300"
                      }`}
                    >
                      <div className="line-clamp-2">
                        {post.text || `(Post Media ${post.mediaType})`}
                      </div>
                      <div className="text-[10px] text-gray-400 mt-1">
                        {post.dateFormatted} · ID: {post.id}
                      </div>
                    </button>
                  ))}
                </div>
              )}

              <input
                type="text"
                value={ruleForm.specificPostId}
                onChange={(e) => setRuleForm((p) => ({ ...p, specificPostId: e.target.value }))}
                placeholder="ID Postingan Threads (otomatis terisi saat dipilih di atas)"
                className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs font-mono text-gray-900 dark:text-white"
              />
            </div>
          )}

          {(ruleForm.mode === "KEYWORD_ONLY" || ruleForm.mode === "HYBRID") && (
            <div className="rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/70 dark:bg-[#0A1128] p-4 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-white">
                <Zap className="w-4 h-4 text-orange-500" />
                <span>Pengaturan Balasan Kata Kunci Cepat (Maks 500 Karakter)</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div className="sm:col-span-2 space-y-1">
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                    Kata Kunci Pemicu (pisahkan koma)
                  </label>
                  <input
                    type="text"
                    value={ruleForm.keywords}
                    onChange={(e) => setRuleForm((p) => ({ ...p, keywords: e.target.value }))}
                    placeholder="mau, info, link, spill"
                    className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white"
                  />
                </div>
                <CustomSelect
                  label="Tipe Cocok"
                  value={ruleForm.keywordMatchStyle}
                  onChange={(val) => setRuleForm((p) => ({ ...p, keywordMatchStyle: val }))}
                  options={["Contains", "Match", "Starts with"]}
                  size="sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                  Variasi Template Balasan (1 baris = 1 variasi acak · dukung {"@{username}"} & Spintax {"{Halo|Hai}"})
                </label>
                <textarea
                  rows={3}
                  value={ruleForm.replyTemplatesText}
                  onChange={(e) =>
                    setRuleForm((p) => ({ ...p, replyTemplatesText: e.target.value }))
                  }
                  className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white"
                />
              </div>

              <SpintaxAntiSpamTips context="comment" />

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                  Link CTA Publik (opsional)
                </label>
                <input
                  type="url"
                  value={ruleForm.replyCtaUrl}
                  onChange={(e) => setRuleForm((p) => ({ ...p, replyCtaUrl: e.target.value }))}
                  placeholder="https://lynk.id/link-kamu"
                  className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white"
                />
              </div>
            </div>
          )}

          {(ruleForm.mode === "AI_ONLY" || ruleForm.mode === "HYBRID") && (
            <div className="rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/70 dark:bg-[#0A1128] p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 text-xs font-bold text-gray-900 dark:text-white">
                  <Bot className="w-4 h-4 text-emerald-500" />
                  <span>Otak AI Smart Reply (Groq AI)</span>
                </div>
                <Switch
                  size="sm"
                  checked={ruleForm.aiEnabled}
                  onChange={(val) => setRuleForm((p) => ({ ...p, aiEnabled: val }))}
                  label="Aktif"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <CustomSelect
                  label="Model Groq AI"
                  value={ruleForm.aiModel}
                  onChange={(val) => setRuleForm((p) => ({ ...p, aiModel: val }))}
                  options={[
                    { value: "openai/gpt-oss-120b", label: "OpenAI 120B (Paling Natural)" },
                    { value: "openai/gpt-oss-20b", label: "OpenAI 20B (Super Cepat)" },
                    { value: "qwen/qwen3.8-27b", label: "Qwen 3.8 27B (Luwes Indonesia)" },
                  ]}
                  size="sm"
                />
                <CustomSelect
                  label="Gaya Bahasa"
                  value={ruleForm.aiTone}
                  onChange={(val) => setRuleForm((p) => ({ ...p, aiTone: val }))}
                  options={["Ramah & Natural", "Santai Sesama Kreator", "Profesional & Sopan"]}
                  size="sm"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                  Persona & Karakter Akun
                </label>
                <input
                  type="text"
                  value={ruleForm.aiPersona}
                  onChange={(e) => setRuleForm((p) => ({ ...p, aiPersona: e.target.value }))}
                  className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white"
                />
              </div>

              <div className="space-y-1">
                <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                  Konteks Produk / Knowledge Base (Anti-Halusinasi)
                </label>
                <textarea
                  rows={3}
                  value={ruleForm.aiProductContext}
                  onChange={(e) =>
                    setRuleForm((p) => ({ ...p, aiProductContext: e.target.value }))
                  }
                  className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                    Link CTA AI (saat user tanya info/link)
                  </label>
                  <input
                    type="url"
                    value={ruleForm.aiCtaLink}
                    onChange={(e) => setRuleForm((p) => ({ ...p, aiCtaLink: e.target.value }))}
                    placeholder="https://lynk.id/link-kamu"
                    className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white"
                  />
                </div>
                <div className="space-y-1">
                  <label className="block text-[11px] font-semibold text-gray-600 dark:text-gray-300">
                    Maks Balasan ke User Sama / Post
                  </label>
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={ruleForm.maxRepliesPerUser}
                    onChange={(e) =>
                      setRuleForm((p) => ({
                        ...p,
                        maxRepliesPerUser: Number(e.target.value) || 2,
                      }))
                    }
                    className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white"
                  />
                </div>
              </div>
            </div>
          )}

          {/* Live Simulator Box */}
          <div className="rounded-xl border border-orange-200 dark:border-orange-900/40 bg-orange-50/50 dark:bg-orange-950/15 p-4 space-y-3">
            <div className="text-xs font-bold text-gray-900 dark:text-white flex items-center gap-1.5">
              <Play className="w-3.5 h-3.5 text-orange-500" />
              <span>Simulasi Live Balas Komentar Threads</span>
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={simInput}
                onChange={(e) => setSimInput(e.target.value)}
                placeholder="Ketik contoh komentar audiens di sini..."
                className="flex-1 rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white"
              />
              <Button
                type="button"
                variant="primary"
                size="sm"
                onClick={handleRunSimulation}
                disabled={simLoading}
                isLoading={simLoading}
                icon={
                  simLoading ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  ) : (
                    <Send className="w-3.5 h-3.5" />
                  )
                }
              >
                Uji
              </Button>
            </div>

            {simResult && (
              <div className="p-3 rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] text-xs space-y-1.5">
                <div className="flex items-center justify-between text-[11px] font-bold">
                  <span className="text-orange-500">
                    Mode Terpilih: {simResult.replyMode}{" "}
                    {simResult.modelUsed ? `(${simResult.modelUsed})` : ""}
                  </span>
                  <span className="text-gray-400">{simResult.replyText.length} / 500 char</span>
                </div>
                <p className="text-gray-900 dark:text-white whitespace-pre-wrap">
                  {simResult.replyText}
                </p>
                <p className="text-[10px] text-gray-400">{simResult.reason}</p>
              </div>
            )}
          </div>

          <div className="flex justify-end gap-2.5 pt-2 border-t border-gray-100 dark:border-[#2C3246]">
            <Button
              type="button"
              variant="secondary"
              size="md"
              onClick={() => setIsRuleModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="md"
              disabled={isPending}
              isLoading={isPending}
              icon={<CheckCircle2 className="w-4 h-4" />}
            >
              {isPending ? "Menyimpan..." : "Simpan Automation"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
