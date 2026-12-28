"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import {
  Activity,
  AlertCircle,
  Bot,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Copy,
  Eye,
  EyeOff,
  KeyRound,
  Link2,
  Loader2,
  MessageSquare,
  Pencil,
  Play,
  Plus,
  RefreshCw,
  Send,
  ShieldAlert,
  Sparkles,
  Trash2,
  TrendingUp,
  Unlink,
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
import {
  connectThreadsAccountAction,
  deleteThreadsRuleAction,
  disconnectThreadsAccountAction,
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
  const [activeTab, setActiveTab] = useState<"koneksi" | "rules" | "dashboard">("koneksi");
  const [isPending, startTransition] = useTransition();
  const [avatarError, setAvatarError] = useState(false);
  const [showManualTokenBox, setShowManualTokenBox] = useState(false);
  const [manualToken, setManualToken] = useState("");

  // Rule Studio Modal
  const [isRuleModalOpen, setIsRuleModalOpen] = useState(false);
  const [ruleForm, setRuleForm] = useState({ ...DEFAULT_RULE_FORM });
  const [threadsPosts, setThreadsPosts] = useState<any[]>([]);
  const [isLoadingPosts, setIsLoadingPosts] = useState(false);

  // Simulator
  const [simInput, setSimInput] = useState("Kak, cara dapetin materinya gimana ya?");
  const [simLoading, setSimLoading] = useState(false);
  const [simResult, setSimResult] = useState<{
    replyMode: string;
    replyText: string;
    reason: string;
    modelUsed?: string;
  } | null>(null);

  // Dashboard pagination
  const [currentPage, setCurrentPage] = useState(1);
  const ITEMS_PER_PAGE = 10;
  const totalPages = Math.ceil((logs || []).length / ITEMS_PER_PAGE) || 1;
  const paginatedLogs = useMemo(() => {
    const start = (currentPage - 1) * ITEMS_PER_PAGE;
    return (logs || []).slice(start, start + ITEMS_PER_PAGE);
  }, [logs, currentPage]);

  const isLinked = Boolean(activeAgent?.isLinked);
  const isExpired = !isAdmin && !isProThreads && Boolean(activeAgent?.isExpired ?? !isProThreads);
  const webhookUrl =
    typeof window !== "undefined"
      ? `${window.location.origin}/api/webhook/threads`
      : "https://www.ruangcreativemuslim.com/api/webhook/threads";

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

  const handleManualConnect = () => {
    if (!manualToken.trim()) {
      showToast("error", "Masukkan Access Token Threads terlebih dahulu.");
      return;
    }
    startTransition(async () => {
      const res = await connectThreadsAccountAction(manualToken.trim(), activeAgent?.id);
      if (res.success) {
        showToast("success", "Akun Threads berhasil terhubung!");
        setManualToken("");
        setShowManualTokenBox(false);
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
      description: `Automasi komentar untuk @${activeAgent.username || "Threads"} akan dijeda. Slot tetap terkunci pada akun yang sama untuk keamanan.`,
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

  return (
    <div className="space-y-6 animate-in fade-in duration-200">
      {/* Top Back Button */}
      <div>
        <BackButton onClick={onBackToAgents} title="Kembali ke Daftar Agen Threads" />
      </div>

      {/* Header & Tabs */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl md:text-3xl font-bold font-heading text-gray-900 dark:text-white tracking-tight">
            {activeAgent?.name || "Threads Automation"}
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-0.5">
            {isLinked
              ? `Terhubung ke @${activeAgent.username} · Meta Threads API`
              : "Belum terhubung — sambungkan lewat OAuth Meta Threads atau Token Manual."}
          </p>
        </div>

        {/* Segmented Control Tabs */}
        <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-gray-100/90 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246] overflow-x-auto max-w-full scrollbar-hide shrink-0">
          {(
            [
              { id: "koneksi", label: "Koneksi Akun" },
              { id: "rules", label: `Aturan (${rules.length})` },
              { id: "dashboard", label: `Dashboard & Log (${logs.length})` },
            ] as const
          ).map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`px-3.5 py-2 rounded-lg text-xs font-bold whitespace-nowrap transition-all cursor-pointer ${
                activeTab === tab.id
                  ? "bg-white dark:bg-[#1E2746] text-gray-900 dark:text-white shadow-xs"
                  : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>
      </div>

      {/* Expired Banner */}
      {isExpired && (
        <div className="rounded-2xl border border-amber-200 dark:border-amber-900/50 bg-amber-50/70 dark:bg-amber-950/20 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-3">
            <AlertCircle className="w-5 h-5 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <h3 className="text-sm font-bold text-amber-900 dark:text-amber-200">
                Masa Aktif Paket PRO Threads Berakhir
              </h3>
              <p className="text-xs text-amber-700 dark:text-amber-300/80">
                Balasan otomatis dijeda sementara hingga masa aktif diperpanjang. Semua aturan dan log tetap aman tersimpan.
              </p>
            </div>
          </div>
          <Button
            variant="primary"
            size="sm"
            onClick={() => onRenewAgent(activeAgent)}
            className="shrink-0"
          >
            Perpanjang Sekarang
          </Button>
        </div>
      )}

      {/* TAB 1: KONEKSI AKUN */}
      {activeTab === "koneksi" && (
        <div className="space-y-5">
          <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] p-5 sm:p-6 bg-white dark:bg-[#141B31] shadow-xs">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-5">
              <div className="flex items-center gap-4 min-w-0">
                <div className="w-16 h-16 rounded-full border border-gray-200 dark:border-[#2C3246] bg-gray-100 dark:bg-[#0A1128] overflow-hidden flex items-center justify-center shrink-0">
                  {activeAgent?.profilePicUrl && !avatarError ? (
                    <img
                      src={activeAgent.profilePicUrl}
                      alt={activeAgent.username}
                      referrerPolicy="no-referrer"
                      onError={() => setAvatarError(true)}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <ThreadsIcon className="w-8 h-8 text-gray-800 dark:text-gray-200" />
                  )}
                </div>
                <div className="min-w-0">
                  <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white truncate">
                    {activeAgent?.name}
                  </h2>
                  {isLinked ? (
                    <>
                      <p className="text-xs sm:text-sm font-medium text-emerald-600 dark:text-emerald-400">
                        ● Terhubung · @{activeAgent.username}
                      </p>
                      {activeAgent.biography && (
                        <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2 max-w-md">
                          {activeAgent.biography}
                        </p>
                      )}
                    </>
                  ) : activeAgent?.boundThreadsUserId ? (
                    <p className="text-xs text-amber-600 dark:text-amber-400 mt-1">
                      Slot terkunci untuk <strong>@{activeAgent.boundUsername}</strong>. Hubungkan kembali akun yang sama.
                    </p>
                  ) : (
                    <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 mt-1">
                      Klik Hubungkan Akun Threads (OAuth) atau gunakan Token User dari Meta App Dashboard.
                    </p>
                  )}
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-2.5 shrink-0">
                <a
                  href={`/api/auth/threads/login?agentId=${encodeURIComponent(activeAgent?.id || "")}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white text-xs sm:text-sm font-bold transition-colors shadow-xs"
                >
                  <Link2 className="w-4 h-4" />
                  {isLinked
                    ? "OAuth Ulang"
                    : activeAgent?.boundUsername
                    ? `Hubungkan @${activeAgent.boundUsername}`
                    : "Hubungkan Akun Threads"}
                </a>

                {isLinked && (
                  <Button
                    variant="secondary"
                    size="md"
                    onClick={handleResync}
                    disabled={isPending}
                    isLoading={isPending}
                  >
                    Sinkronkan Ulang
                  </Button>
                )}

                <Button
                  variant="secondary"
                  size="md"
                  onClick={() => setShowManualTokenBox((v) => !v)}
                >
                  Token Manual
                </Button>

                {isLinked && (
                  <Button
                    variant="danger"
                    size="md"
                    onClick={handleDisconnect}
                    disabled={isPending}
                    icon={<Unlink className="w-3.5 h-3.5" />}
                  >
                    Putuskan
                  </Button>
                )}
              </div>
            </div>
          </div>

          {showManualTokenBox && (
            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 space-y-3 shadow-xs">
              <h3 className="text-xs sm:text-sm font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <KeyRound className="w-4 h-4 text-orange-500" />
                Koneksi Manual via Threads Access Token (User Token Generator Meta)
              </h3>
              <p className="text-xs text-gray-500 dark:text-gray-400">
                Cocok untuk testing cepat memakai Threads User Token dari Meta App Dashboard → Use cases → Access the Threads API → User Token Generator.
              </p>
              <div className="flex flex-col sm:flex-row gap-2.5">
                <input
                  type="password"
                  value={manualToken}
                  onChange={(e) => setManualToken(e.target.value)}
                  placeholder="THAA... (tempel access token Threads)"
                  className="flex-1 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246] px-4 py-2 text-xs font-mono text-gray-900 dark:text-white focus:outline-none focus:border-orange-500"
                />
                <Button
                  variant="primary"
                  size="md"
                  onClick={handleManualConnect}
                  disabled={isPending}
                  isLoading={isPending}
                >
                  Simpan & Hubungkan
                </Button>
              </div>
            </div>
          )}

          {/* Quota & API Info Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 space-y-3">
              <div className="flex items-center justify-between text-xs font-bold">
                <span className="text-gray-900 dark:text-white">
                  Kuota Balas Komentar Threads (24 Jam)
                </span>
                <span className="text-orange-500">
                  {quota.replyQuotaUsage} / {quota.replyQuotaTotal}
                </span>
              </div>
              <div className="w-full h-2.5 rounded-full bg-gray-100 dark:bg-[#0A1128] overflow-hidden border border-gray-200 dark:border-[#2C3246]">
                <div
                  className="h-full bg-orange-500 rounded-full transition-all"
                  style={{
                    width: `${Math.min(
                      100,
                      Math.round((quota.replyQuotaUsage / Math.max(1, quota.replyQuotaTotal)) * 100)
                    )}%`,
                  }}
                />
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                Meta Threads API membatasi 1.000 balasan komentar per 24 jam. Gunakan batas balasan per user di setiap aturan agar tetap aman.
              </p>
            </div>

            <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-bold text-gray-900 dark:text-white">
                  Info Webhook & Groq AI Key
                </span>
                <Link
                  href="/pengaturan?tab=api"
                  className="text-[11px] font-bold text-orange-500 hover:underline shrink-0"
                >
                  Atur Groq API Key →
                </Link>
              </div>
              <div className="flex items-center gap-2 p-2 rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246]">
                <code className="text-[11px] text-gray-700 dark:text-gray-300 truncate flex-1 font-mono">
                  {webhookUrl}
                </code>
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard?.writeText(webhookUrl);
                    showToast("success", "URL Webhook Threads disalin!");
                  }}
                  className="p-1.5 rounded-lg hover:bg-gray-200 dark:hover:bg-[#1E2746] text-gray-500 dark:text-gray-300 cursor-pointer shrink-0"
                  title="Salin Webhook URL"
                >
                  <Copy className="w-3.5 h-3.5" />
                </button>
              </div>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 leading-relaxed">
                Threads mendukung balasan <strong>komentar publik</strong> secara real-time melalui Meta Webhook topik <strong>moderate → replies</strong>.
              </p>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: RULES (HYBRID KEYWORD + AI) */}
      {activeTab === "rules" && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white">
                Aturan Balas Komentar Threads
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                Prioritaskan balasan instan berbasis kata kunci, atau biarkan Groq AI membalas pertanyaan secara natural.
              </p>
            </div>
            <Button
              variant="primary"
              size="md"
              onClick={openNewRuleModal}
              icon={<Plus className="w-4 h-4" />}
              className="self-start sm:self-auto"
            >
              Buat Aturan Baru
            </Button>
          </div>

          {rules.length === 0 ? (
            <div className="rounded-2xl border-2 border-dashed border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-10 text-center space-y-3">
              <Sparkles className="w-10 h-10 mx-auto text-orange-500" />
              <p className="text-sm font-bold text-gray-900 dark:text-white">
                Belum ada aturan Threads aktif.
              </p>
              <p className="text-xs text-gray-500 dark:text-gray-400 max-w-md mx-auto">
                Buat aturan pertama dengan mode Hybrid (Keyword + Groq AI) agar setiap komentar di utas Anda dijawab cepat 24 jam penuh.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {rules.map((rule: any) => (
                <div
                  key={rule.id}
                  className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 flex flex-col justify-between gap-4 shadow-xs"
                >
                  <div className="space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <div className="flex flex-wrap items-center gap-1.5 mb-1.5">
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-orange-500/10 text-orange-500 border border-orange-500/20">
                            {rule.mode}
                          </span>
                          <span className="px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 dark:bg-[#0A1128] text-gray-600 dark:text-gray-300 border border-gray-200 dark:border-[#2C3246]">
                            {rule.triggerType === "SPECIFIC_POST" ? "Postingan Tertentu" : "Semua Utas"}
                          </span>
                        </div>
                        <h3 className="font-bold text-base text-gray-900 dark:text-white">
                          {rule.name}
                        </h3>
                      </div>

                      <Switch
                        size="sm"
                        checked={Boolean(rule.isActive)}
                        onChange={async (checked) => {
                          const res = await toggleThreadsRuleAction(rule.id, checked);
                          if (!res.success) {
                            showToast("error", res.error || "Gagal mengubah status aturan.");
                          }
                          await onMutate();
                        }}
                      />
                    </div>

                    {Array.isArray(rule.keywords) && rule.keywords.length > 0 && (
                      <div className="flex flex-wrap gap-1.5">
                        {rule.keywords.slice(0, 6).map((kw: string, i: number) => (
                          <span
                            key={i}
                            className="text-[11px] font-semibold px-2 py-0.5 rounded-lg bg-gray-100 dark:bg-[#0A1128] text-gray-700 dark:text-gray-300 border border-gray-200 dark:border-[#2C3246]"
                          >
                            {kw}
                          </span>
                        ))}
                      </div>
                    )}

                    {rule.specificPostText && (
                      <p className="text-[11px] text-gray-500 dark:text-gray-400 italic line-clamp-2 bg-gray-50 dark:bg-[#0A1128] p-2.5 rounded-xl border border-gray-200 dark:border-[#2C3246]">
                        “{rule.specificPostText}”
                      </p>
                    )}

                    <div className="text-[11px] font-medium text-gray-500 dark:text-gray-400 flex items-center justify-between pt-1">
                      <span>
                        Level: {rule.replyToLevel === "ALL_LEVELS" ? "Semua Level" : "Komentar Utama"}
                      </span>
                      <span>{rule._count?.logs || 0} log</span>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-[#2C3246]">
                    <Button
                      variant="secondary"
                      size="sm"
                      onClick={() => openEditRuleModal(rule)}
                      icon={<Pencil className="w-3.5 h-3.5" />}
                    >
                      Edit
                    </Button>
                    <Button
                      variant="danger"
                      size="sm"
                      onClick={() =>
                        onRequestConfirm({
                          title: "Hapus Aturan Threads?",
                          description: `Yakin menghapus aturan "${rule.name}"?`,
                          confirmText: "Hapus",
                          onConfirm: async () => {
                            const res = await deleteThreadsRuleAction(rule.id);
                            if (res.success) {
                              showToast("success", "Aturan dihapus.");
                              await onMutate();
                            } else {
                              showToast("error", res.error || "Gagal menghapus aturan.");
                            }
                          },
                        })
                      }
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                    >
                      Hapus
                    </Button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* TAB 3: DASHBOARD & LOG */}
      {activeTab === "dashboard" && (
        <div className="space-y-6">
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 bg-white dark:bg-[#141B31] space-y-2">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 gap-2">
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider line-clamp-1">
                  Balasan Terkirim
                </span>
                <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center shrink-0">
                  <MessageSquare className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-heading text-gray-900 dark:text-white">
                {(stats?.totalReplies || 0).toLocaleString("id-ID")}
              </div>
              <p className="text-[11px] text-gray-400">Total balasan otomatis berhasil</p>
            </div>

            <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 bg-white dark:bg-[#141B31] space-y-2">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 gap-2">
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider line-clamp-1">
                  Keyword Cepat
                </span>
                <div className="w-8 h-8 rounded-lg bg-sky-500/10 text-sky-500 flex items-center justify-center shrink-0">
                  <Zap className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-heading text-gray-900 dark:text-white">
                {(stats?.keywordReplies || 0).toLocaleString("id-ID")}
              </div>
              <p className="text-[11px] text-gray-400">Cocok kata kunci template</p>
            </div>

            <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 bg-white dark:bg-[#141B31] space-y-2">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 gap-2">
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider line-clamp-1">
                  AI Smart Reply
                </span>
                <div className="w-8 h-8 rounded-lg bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
                  <Bot className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-heading text-gray-900 dark:text-white">
                {(stats?.aiReplies || 0).toLocaleString("id-ID")}
              </div>
              <p className="text-[11px] text-gray-400">Dijawab oleh otak Groq AI</p>
            </div>

            <div className="rounded-2xl border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 bg-white dark:bg-[#141B31] space-y-2">
              <div className="flex items-center justify-between text-gray-500 dark:text-gray-400 gap-2">
                <span className="text-[10px] sm:text-xs font-semibold uppercase tracking-wider line-clamp-1">
                  Success Rate
                </span>
                <div className="w-8 h-8 rounded-lg bg-purple-500/10 text-purple-500 flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
              <div className="text-2xl sm:text-3xl font-black font-heading text-gray-900 dark:text-white">
                {stats?.successRate || "100%"}
              </div>
              <p className="text-[11px] text-gray-400">Rasio keberhasilan webhook</p>
            </div>
          </div>

          <div className="rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-base sm:text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
                <Activity className="w-4 h-4 text-orange-500" />
                Riwayat Komentar & Moderasi Threads
              </h2>
              <Button
                variant="secondary"
                size="sm"
                onClick={() => onMutate()}
                icon={<RefreshCw className="w-3.5 h-3.5" />}
              >
                Refresh
              </Button>
            </div>

            {paginatedLogs.length === 0 ? (
              <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 py-8 text-center">
                Belum ada log balasan Threads yang tercatat.
              </p>
            ) : (
              <div className="space-y-3">
                {paginatedLogs.map((log: any) => (
                  <div
                    key={log.id}
                    className="p-4 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50/70 dark:bg-[#0A1128] flex flex-col sm:flex-row sm:items-start justify-between gap-3"
                  >
                    <div className="space-y-1.5 flex-1 min-w-0">
                      <div className="flex flex-wrap items-center gap-2 text-[11px]">
                        <span className="font-bold text-gray-900 dark:text-white">
                          @{log.fromUsername}
                        </span>
                        <span
                          className={`px-2 py-0.5 rounded-full font-bold text-[10px] border ${
                            log.replyMode === "AI"
                              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                              : log.replyMode === "KEYWORD"
                              ? "bg-sky-500/10 border-sky-500/20 text-sky-600 dark:text-sky-400"
                              : "bg-gray-500/10 border-gray-500/20 text-gray-500"
                          }`}
                        >
                          {log.replyMode}
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full font-bold text-[10px] ${
                            log.status === "SENT"
                              ? "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400"
                              : log.status === "FAILED"
                              ? "bg-rose-500/10 text-rose-600 dark:text-rose-400"
                              : "bg-gray-200 dark:bg-white/10 text-gray-500"
                          }`}
                        >
                          {log.status === "SENT" ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : log.status === "FAILED" ? (
                            <XCircle className="w-3 h-3" />
                          ) : null}
                          {log.status}
                        </span>
                        {log.rule?.name && (
                          <span className="text-gray-400">· {log.rule.name}</span>
                        )}
                      </div>

                      <p className="text-xs text-gray-800 dark:text-gray-200 font-medium">
                        Komentar: “{log.incomingText}”
                      </p>

                      {log.outgoingText && (
                        <p className="text-xs text-gray-600 dark:text-gray-300 bg-white dark:bg-[#141B31] p-2.5 rounded-xl border border-gray-200 dark:border-[#2C3246]">
                          ↳ Balasan: {log.outgoingText}
                        </p>
                      )}

                      {log.status === "FAILED" && log.errorMessage && (
                        <p className="text-[11px] font-semibold text-rose-500 flex items-center gap-1">
                          <ShieldAlert className="w-3.5 h-3.5 shrink-0" />
                          {log.errorMessage}
                        </p>
                      )}
                    </div>

                    <div className="flex items-center gap-2 shrink-0">
                      {log.status === "FAILED" && (
                        <Button
                          variant="primary"
                          size="sm"
                          onClick={async () => {
                            const res = await retryFailedThreadsLogAction(log.id);
                            if (res.success) {
                              showToast("success", "Balasan Threads berhasil dikirim ulang!");
                              await onMutate();
                            } else {
                              showToast("error", res.error || "Retry gagal.");
                            }
                          }}
                        >
                          Kirim Ulang
                        </Button>
                      )}

                      <Button
                        variant="secondary"
                        size="sm"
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
                        icon={
                          log.isHidden ? (
                            <Eye className="w-3.5 h-3.5" />
                          ) : (
                            <EyeOff className="w-3.5 h-3.5" />
                          )
                        }
                      >
                        {log.isHidden ? "Tampilkan" : "Sembunyikan"}
                      </Button>
                    </div>
                  </div>
                ))}

                {totalPages > 1 && (
                  <div className="flex items-center justify-between pt-2">
                    <span className="text-xs text-gray-500">
                      Halaman {currentPage} dari {totalPages}
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={currentPage <= 1}
                        onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      >
                        <ChevronLeft className="w-4 h-4" />
                      </Button>
                      <Button
                        variant="secondary"
                        size="sm"
                        disabled={currentPage >= totalPages}
                        onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      >
                        <ChevronRight className="w-4 h-4" />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}

      {/* RULE STUDIO & LIVE SIMULATOR MODAL */}
      <Modal
        isOpen={isRuleModalOpen}
        onClose={() => setIsRuleModalOpen(false)}
        maxWidth="3xl"
        title={ruleForm.id ? "Edit Aturan Threads" : "Buat Aturan Balas Komentar Threads"}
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

          {/* Target Post */}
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

          {/* Keyword Section */}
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

          {/* AI Section */}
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
                icon={simLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Send className="w-3.5 h-3.5" />}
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
              {isPending ? "Menyimpan..." : "Simpan Aturan Threads"}
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
}
