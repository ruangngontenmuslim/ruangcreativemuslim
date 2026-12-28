"use client";

import React, { useEffect, useState } from "react";
import {
  AlertCircle,
  BookOpen,
  Check,
  ChevronDown,
  Loader2,
  MessageSquare,
  RefreshCw,
  Save,
  SlidersHorizontal,
  X,
} from "lucide-react";
import { CustomSelect } from "@/components/ui/CustomSelect";
import { Switch } from "@/components/ui/Switch";
import { ThreadsIcon } from "../components/AutomationIcons";
import { SpintaxAntiSpamTips } from "../components/SpintaxAntiSpamTips";
import {
  TriggerKeywordBuilder,
  type KeywordRuleOption,
} from "../components/TriggerKeywordBuilder";
import {
  ThreadsPhonePreview,
  type ThreadsAgentInfo,
  type ThreadsPostItem,
  type ThreadsRuleFormState,
  type ThreadsSimResult,
} from "./ThreadsPhonePreview";

interface ThreadsRuleStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  ruleForm: ThreadsRuleFormState;
  setRuleForm: React.Dispatch<React.SetStateAction<ThreadsRuleFormState>>;
  onSaveRule: (e: React.FormEvent) => void;
  isPending: boolean;
  isLinked: boolean;
  isFeedLive: boolean;
  isLoadingPosts: boolean;
  threadsPosts: ThreadsPostItem[];
  onRefreshPosts: () => void;
  activeAgent: ThreadsAgentInfo | null;
  simInput: string;
  setSimInput: (val: string) => void;
  simLoading: boolean;
  simResult: ThreadsSimResult | null;
  onRunSimulation: (overrideText?: string) => void;
}

const TARGET_OPTIONS = [
  {
    value: "ALL_POSTS",
    label: "Semua Postingan",
  },
  {
    value: "SPECIFIC_POST",
    label: "Postingan Tertentu",
  },
];

const MODE_OPTIONS = [
  {
    value: "HYBRID",
    label: "Hybrid (Kata Kunci + AI)",
    explanation:
      "Komentar yang mengandung kata kunci langsung dibalas cepat memakai template. Pertanyaan lain di luar kata kunci otomatis dijawab AI sesuai info produk Anda.",
  },
  {
    value: "KEYWORD_ONLY",
    label: "Kata Kunci / Template Saja",
    explanation:
      "Hanya membalas komentar memakai variasi template yang Anda atur di bawah, tanpa menggunakan AI.",
  },
  {
    value: "AI_ONLY",
    label: "AI Smart Reply Penuh",
    explanation:
      "Balasan ditulis otomatis dan natural oleh AI berdasarkan info produk Anda (tanpa memakai template kata kunci).",
  },
];

export function ThreadsRuleStudioModal({
  isOpen,
  onClose,
  ruleForm,
  setRuleForm,
  onSaveRule,
  isPending,
  isLinked,
  isFeedLive,
  isLoadingPosts,
  threadsPosts,
  onRefreshPosts,
  activeAgent,
  simInput,
  setSimInput,
  simLoading,
  simResult,
  onRunSimulation,
}: ThreadsRuleStudioModalProps) {
  const [isTargetDropdownOpen, setIsTargetDropdownOpen] = useState(false);
  const [isModeDropdownOpen, setIsModeDropdownOpen] = useState(false);
  const [showAllPostsModal, setShowAllPostsModal] = useState(false);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".threads-target-dropdown")) {
        setIsTargetDropdownOpen(false);
      }
      if (!target.closest(".threads-mode-dropdown")) {
        setIsModeDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  if (!isOpen) return null;

  const isEditing = Boolean(ruleForm.id);
  const selectedPost =
    threadsPosts.find((p) => p.id === ruleForm.specificPostId) ||
    (ruleForm.specificPostId
      ? {
          id: ruleForm.specificPostId,
          mediaType: "TEXT_POST",
          text: ruleForm.specificPostText || "",
          timestamp: "",
          dateFormatted: "Postingan Terpilih",
        }
      : threadsPosts[0] || null);

  const selectedTargetLabel =
    TARGET_OPTIONS.find((t) => t.value === ruleForm.triggerType)?.label ||
    "Semua Postingan";
  const selectedModeMeta =
    MODE_OPTIONS.find((m) => m.value === ruleForm.mode) || MODE_OPTIONS[0];

  const isHybrid = ruleForm.mode === "HYBRID";
  const isKeywordOnly = ruleForm.mode === "KEYWORD_ONLY";
  const isAiOnly = ruleForm.mode === "AI_ONLY";

  const updateProductField = (patch: Partial<ThreadsRuleFormState["productInfo"]>) => {
    setRuleForm((p) => ({
      ...p,
      productInfo: {
        ...p.productInfo,
        ...patch,
      },
    }));
  };

  const renderPostGridCard = (post: ThreadsPostItem, compactInGrid: boolean) => {
    const isSelected = ruleForm.specificPostId === post.id;
    const coverImg = post.thumbnailUrl || post.mediaUrl;
    const badgeLabel =
      post.mediaType === "VIDEO"
        ? "VIDEO"
        : post.mediaType === "CAROUSEL_ALBUM"
        ? "CAROUSEL"
        : null;

    return (
      <button
        key={post.id}
        type="button"
        onClick={() => {
          setRuleForm((p) => ({
            ...p,
            specificPostId: post.id,
            specificPostText: post.text || p.specificPostText,
          }));
          if (!compactInGrid) {
            setShowAllPostsModal(false);
          }
        }}
        title={post.text || `Post Threads (${post.mediaType})`}
        className={`group relative w-full aspect-[4/5] rounded-xl overflow-hidden border-2 transition-all cursor-pointer block text-left bg-gray-100 dark:bg-[#0A1128] ${
          isSelected
            ? "border-blue-600 ring-2 ring-blue-500/30 scale-[1.02] shadow-md z-10"
            : "border-gray-200 dark:border-white/10 hover:border-gray-400 dark:hover:border-white/30 opacity-90 hover:opacity-100"
        }`}
      >
        {coverImg ? (
          <img
            src={coverImg}
            alt={post.text?.slice(0, 40) || "Postingan Threads"}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-200 group-hover:scale-105"
          />
        ) : (
          <div className="w-full h-full p-2.5 flex flex-col justify-between bg-gradient-to-b from-white to-gray-50 dark:from-[#161E35] dark:to-[#0F1527]">
            <div className="flex items-center justify-between gap-1">
              <ThreadsIcon className="w-3.5 h-3.5 text-gray-500 dark:text-gray-400 shrink-0" />
              <span className="text-[8px] font-semibold text-gray-400 truncate">
                {post.dateFormatted}
              </span>
            </div>
            <p
              className={`text-gray-700 dark:text-gray-200 font-medium leading-snug break-words ${
                compactInGrid ? "text-[10px] line-clamp-4" : "text-[11px] line-clamp-5"
              }`}
            >
              {post.text || `(Post Media ${post.mediaType})`}
            </p>
            <div className="text-[8px] font-mono text-gray-400 truncate">Teks</div>
          </div>
        )}

        {badgeLabel && (
          <div className="absolute top-1.5 right-1.5 bg-black/70 backdrop-blur-xs rounded px-1.5 py-0.5 text-[8px] font-bold text-white shadow-xs">
            {badgeLabel}
          </div>
        )}

        {isSelected && (
          <div className="absolute top-1.5 left-1.5 w-5 h-5 rounded-full bg-blue-600 text-white flex items-center justify-center shadow-xs">
            <Check className="w-3 h-3 stroke-[3]" />
          </div>
        )}
      </button>
    );
  };

  return (
    <>
      <div className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/60 backdrop-blur-sm animate-in fade-in duration-200">
        <div className="w-full max-w-6xl h-[92vh] max-h-[860px] bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] rounded-2xl shadow-2xl overflow-hidden flex flex-col">
          {/* Top Header Mobile / Tablet Close */}
          <div className="lg:hidden flex items-center justify-between px-5 py-3 border-b border-gray-100 dark:border-[#2C3246]">
            <div className="flex items-center gap-2">
              <h3 className="font-bold text-sm text-gray-900 dark:text-white">
                {isEditing ? "Edit Otomasi" : "Buat Otomasi Baru"}
              </h3>
              <span
                className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  ruleForm.isActive
                    ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400"
                    : "bg-amber-500/15 text-amber-500 dark:text-amber-400"
                }`}
              >
                {ruleForm.isActive ? "Aktif" : "Dijeda"}
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* 2-Column Split Grid (42% Kiri / 58% Kanan) */}
          <div className="flex-1 grid grid-cols-1 lg:grid-cols-12 overflow-hidden">
            {/* LEFT COLUMN: Form Builder */}
            <div className="lg:col-span-5 xl:col-span-5 p-6 md:p-8 overflow-y-auto space-y-6 border-b lg:border-b-0 lg:border-r border-gray-200 dark:border-[#2C3246]">
              {/* Header Title + Active Toggle */}
              <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#2C3246] gap-3">
                <div>
                  <h2 className="text-xl md:text-2xl font-black font-heading text-gray-900 dark:text-white">
                    {isEditing ? "Edit Otomasi" : "Buat Otomasi Baru"}
                  </h2>
                  <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                    {ruleForm.isActive
                      ? "Aturan aktif & siap merespons komentar"
                      : "Aturan sedang dijeda (tidak akan merespons komentar)"}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span
                    className={`text-xs font-bold ${
                      ruleForm.isActive
                        ? "text-emerald-600 dark:text-emerald-400"
                        : "text-amber-500"
                    }`}
                  >
                    {ruleForm.isActive ? "Aktif" : "Dijeda"}
                  </span>
                  <Switch
                    checked={Boolean(ruleForm.isActive)}
                    onChange={(val) => setRuleForm((p) => ({ ...p, isActive: val }))}
                  />
                </div>
              </div>

              {!ruleForm.isActive && (
                <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-700 dark:text-amber-400 flex items-start gap-2.5 text-xs">
                  <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-500" />
                  <div>
                    <p className="font-bold">Status: Aturan Sedang Dijeda</p>
                    <p className="text-[11px] opacity-90 mt-0.5">
                      Komentar Threads tidak akan dibalas otomatis selama aturan ini dijeda. Geser
                      toggle di atas ke <strong>Aktif</strong> agar sistem langsung merespons setelah
                      disimpan.
                    </p>
                  </div>
                </div>
              )}

              <form onSubmit={onSaveRule} className="space-y-6">
                {/* 1. Nama Otomasi */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                    Nama Otomasi <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={ruleForm.name}
                    onChange={(e) => setRuleForm((p) => ({ ...p, name: e.target.value }))}
                    placeholder="Auto Reply Komentar Threads"
                    className="w-full px-4 py-2.5 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-sm text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-gray-900/20 dark:focus:ring-white/20 transition-all font-medium"
                  />
                  {!ruleForm.name.trim() && (
                    <p className="text-[11px] text-rose-500 font-medium">
                      Silakan masukkan nama otomasi
                    </p>
                  )}
                </div>

                {/* 2. Target Otomasi */}
                <div className="relative threads-target-dropdown space-y-1.5">
                  <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                    Target Otomasi <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsTargetDropdownOpen((v) => !v)}
                    className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-[#141B31] text-sm text-gray-900 dark:text-white flex items-center justify-between transition-all cursor-pointer ${
                      isTargetDropdownOpen
                        ? "border-orange-500 ring-2 ring-orange-500/20"
                        : "border-gray-200 dark:border-[#2C3246] hover:border-gray-300 dark:hover:border-white/20"
                    }`}
                  >
                    <span className="font-medium">{selectedTargetLabel}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 transition-transform ${
                        isTargetDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isTargetDropdownOpen && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                      <div className="px-4 py-1 text-[11px] font-bold text-gray-900 dark:text-white uppercase tracking-wider">
                        Postingan
                      </div>
                      {TARGET_OPTIONS.map((item) => {
                        const isSelected = ruleForm.triggerType === item.value;
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => {
                              setRuleForm((p) => ({ ...p, triggerType: item.value }));
                              setIsTargetDropdownOpen(false);
                              if (
                                item.value === "SPECIFIC_POST" &&
                                isLinked &&
                                threadsPosts.length === 0
                              ) {
                                onRefreshPosts();
                              }
                            }}
                            className={`w-full px-4 py-2 text-left text-xs sm:text-sm font-medium flex items-center justify-between transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold"
                                : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
                            }`}
                          >
                            <span>{item.label}</span>
                            {isSelected && (
                              <Check className="w-4 h-4 text-orange-600 dark:text-orange-400 stroke-[2.5] shrink-0" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>

                {/* 3. Pilih Postingan (1:1 InstagramRuleStudioModal Grid 4 Kotak + Lihat semua) */}
                {ruleForm.triggerType === "SPECIFIC_POST" && (
                  <div className="space-y-2.5 pt-1 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <label className="text-xs font-bold text-gray-800 dark:text-gray-200">
                          Pilih Postingan
                        </label>
                        {isFeedLive && isLinked && (
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20 flex items-center gap-1">
                            <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse" />
                            LIVE FEED META
                          </span>
                        )}
                      </div>

                      <div className="flex items-center gap-2.5">
                        {isLinked && (
                          <button
                            type="button"
                            onClick={onRefreshPosts}
                            disabled={isLoadingPosts}
                            className="text-xs font-semibold text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white flex items-center gap-1 cursor-pointer disabled:opacity-50"
                            title="Muat Ulang Postingan"
                          >
                            <RefreshCw
                              className={`w-3 h-3 ${isLoadingPosts ? "animate-spin" : ""}`}
                            />
                            <span>Muat Ulang</span>
                          </button>
                        )}
                        {isLinked && threadsPosts.length > 4 && (
                          <button
                            type="button"
                            onClick={() => setShowAllPostsModal(true)}
                            className="text-xs font-bold text-blue-600 dark:text-blue-400 hover:underline cursor-pointer"
                          >
                            Lihat semua ({threadsPosts.length})
                          </button>
                        )}
                      </div>
                    </div>

                    {!isLinked ? (
                      <div className="p-3.5 rounded-xl border border-amber-200 dark:border-amber-500/20 bg-amber-50/70 dark:bg-amber-500/5 text-xs text-amber-800 dark:text-amber-300 flex items-start gap-2.5">
                        <AlertCircle className="w-4 h-4 shrink-0 text-amber-500 mt-0.5" />
                        <div className="space-y-1">
                          <p className="font-bold">Akun Threads Belum Terhubung</p>
                          <p className="text-[11px] text-amber-700/80 dark:text-amber-400/80 leading-relaxed">
                            Daftar postingan asli Anda belum dapat dimuat. Hubungkan kembali akun
                            di tab <strong>Koneksi Akun</strong> untuk memilih postingan spesifik.
                          </p>
                        </div>
                      </div>
                    ) : isLoadingPosts ? (
                      <div className="p-4 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50 dark:bg-[#0A1128] flex items-center justify-center gap-2 text-xs text-gray-500">
                        <RefreshCw className="w-4 h-4 animate-spin text-gray-400" />
                        <span>Memuat postingan Threads Anda...</span>
                      </div>
                    ) : threadsPosts.length === 0 ? (
                      <div className="p-3.5 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-gray-50 dark:bg-[#0A1128] text-center text-xs text-gray-500 space-y-1">
                        <p className="font-semibold text-gray-700 dark:text-gray-300">
                          Belum Ada Postingan Ditemukan
                        </p>
                        <p className="text-[11px] text-gray-400">
                          Pastikan akun Threads Anda sudah memiliki postingan publik.
                        </p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-4 gap-2.5">
                        {threadsPosts.slice(0, 4).map((post) => renderPostGridCard(post, true))}
                      </div>
                    )}

                    <input
                      type="text"
                      value={ruleForm.specificPostId}
                      onChange={(e) =>
                        setRuleForm((p) => ({ ...p, specificPostId: e.target.value }))
                      }
                      placeholder="ID Postingan Threads (otomatis terisi saat diklik)"
                      className="w-full rounded-xl bg-gray-50 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-[11px] font-mono text-gray-700 dark:text-gray-300"
                    />
                  </div>
                )}

                {/* 4. Mode Balasan Komentar (Dropdown Hemat Ruang + Penjelasan Singkat) */}
                <div className="relative threads-mode-dropdown space-y-1.5">
                  <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                    Mode Balasan Komentar <span className="text-rose-500">*</span>
                  </label>
                  <button
                    type="button"
                    onClick={() => setIsModeDropdownOpen((v) => !v)}
                    className={`w-full px-4 py-2.5 rounded-xl border bg-white dark:bg-[#141B31] text-sm text-gray-900 dark:text-white flex items-center justify-between transition-all cursor-pointer ${
                      isModeDropdownOpen
                        ? "border-orange-500 ring-2 ring-orange-500/20"
                        : "border-gray-200 dark:border-[#2C3246] hover:border-gray-300 dark:hover:border-white/20"
                    }`}
                  >
                    <span className="font-medium">{selectedModeMeta.label}</span>
                    <ChevronDown
                      className={`w-4 h-4 text-gray-400 transition-transform ${
                        isModeDropdownOpen ? "rotate-180" : ""
                      }`}
                    />
                  </button>

                  {isModeDropdownOpen && (
                    <div className="absolute left-0 right-0 mt-1.5 bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] rounded-2xl shadow-2xl py-2 z-50 animate-in fade-in zoom-in-95 duration-150">
                      {MODE_OPTIONS.map((item) => {
                        const isSelected = ruleForm.mode === item.value;
                        return (
                          <button
                            key={item.value}
                            type="button"
                            onClick={() => {
                              setRuleForm((p) => ({
                                ...p,
                                mode: item.value,
                                triggerCommentType:
                                  item.value === "HYBRID"
                                    ? "KEYWORDS"
                                    : item.value === "AI_ONLY" && !isEditing
                                    ? "ALL"
                                    : p.triggerCommentType,
                              }));
                              setIsModeDropdownOpen(false);
                            }}
                            className={`w-full px-4 py-2.5 text-left text-xs sm:text-sm font-medium flex items-start justify-between gap-2 transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-orange-500/10 text-orange-600 dark:text-orange-400 font-bold"
                                : "text-gray-600 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-white/5"
                            }`}
                          >
                            <div className="space-y-0.5">
                              <div>{item.label}</div>
                              <p className="text-[11px] font-normal text-gray-500 dark:text-gray-400 leading-snug">
                                {item.explanation}
                              </p>
                            </div>
                            {isSelected && (
                              <Check className="w-4 h-4 text-orange-600 dark:text-orange-400 stroke-[2.5] shrink-0 mt-0.5" />
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}

                  {/* Penjelasan Mode Aktif */}
                  <div className="px-3.5 py-2.5 rounded-xl bg-gray-50/90 dark:bg-[#0A1128] border border-gray-200/80 dark:border-[#2C3246] flex items-start gap-2 text-[11px] text-gray-600 dark:text-gray-300 leading-relaxed">
                    <SlidersHorizontal className="w-3.5 h-3.5 text-orange-500 shrink-0 mt-0.5" />
                    <span>{selectedModeMeta.explanation}</span>
                  </div>
                </div>

                {/* 5. Kedalaman Komentar (Simple) */}
                <CustomSelect
                  label="Kedalaman Komentar"
                  value={ruleForm.replyToLevel}
                  onChange={(val) => setRuleForm((p) => ({ ...p, replyToLevel: val }))}
                  options={[
                    { value: "TOP_LEVEL", label: "Komentar Utama Saja" },
                    { value: "ALL_LEVELS", label: "Semua Komentar & Balasan" },
                  ]}
                  size="sm"
                />

                {/* 6. Trigger Komentar (Persis TriggerKeywordBuilder IG!) */}
                <div className="pt-2 border-t border-gray-200 dark:border-[#2C3246]">
                  <TriggerKeywordBuilder
                    mode="COMMENT"
                    triggerCommentType={isHybrid ? "KEYWORDS" : ruleForm.triggerCommentType}
                    keywords={ruleForm.keywords}
                    keywordRule={ruleForm.keywordMatchStyle}
                    lockToKeywords={isHybrid}
                    keywordsHint={
                      isHybrid
                        ? "Komentar yang mengandung kata kunci di atas dibalas cepat memakai template. Komentar lain di luar kata kunci otomatis dijawab AI."
                        : isAiOnly
                        ? "AI hanya akan membalas komentar yang mengandung kata kunci di atas."
                        : undefined
                    }
                    onChange={(next) =>
                      setRuleForm((p) => ({
                        ...p,
                        ...(next.triggerCommentType !== undefined
                          ? { triggerCommentType: next.triggerCommentType }
                          : {}),
                        ...(next.keywords !== undefined ? { keywords: next.keywords } : {}),
                        ...(next.keywordRule !== undefined
                          ? { keywordMatchStyle: next.keywordRule as KeywordRuleOption }
                          : {}),
                      }))
                    }
                  />
                </div>

                {/* 7. Balasan Komentar (Template & Spintax, muncul di Hybrid & Kata Kunci Saja) */}
                {(isHybrid || isKeywordOnly) && (
                  <div className="space-y-3 pt-4 border-t border-gray-200 dark:border-[#2C3246]">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-orange-500 shrink-0" />
                      <div>
                        <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                          Balasan Komentar
                        </h3>
                        <p className="text-xs text-gray-500 dark:text-gray-400">
                          Isi balasan cepat untuk komentar yang memicu aturan ini (maks 500 karakter)
                        </p>
                      </div>
                    </div>

                    <div className="p-4 rounded-xl border border-gray-200/80 dark:border-[#2C3246] bg-gray-50/40 dark:bg-white/[0.02] space-y-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                          Variasi Balasan (1 baris = 1 variasi acak · dukung {"@{username}"} &
                          Spintax {"{Halo|Hai}"})
                        </label>
                        <textarea
                          rows={3}
                          value={ruleForm.replyTemplatesText}
                          onChange={(e) =>
                            setRuleForm((p) => ({ ...p, replyTemplatesText: e.target.value }))
                          }
                          placeholder="@{username} {Halo kak|Siap kak}, detail lengkapnya cek di sini ya!"
                          className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                        />
                      </div>

                      <SpintaxAntiSpamTips context="comment" />

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                          Link CTA Publik (Opsional)
                        </label>
                        <input
                          type="url"
                          value={ruleForm.replyCtaUrl}
                          onChange={(e) =>
                            setRuleForm((p) => ({ ...p, replyCtaUrl: e.target.value }))
                          }
                          placeholder="https://lynk.id/link-kamu"
                          className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                        />
                      </div>
                    </div>
                  </div>
                )}

                {/* 8. Info Produk & Gaya Balasan (Disamakan dengan AI CS DM IG, Netral Tanpa Warna/Ikon AI) */}
                {(isHybrid || isAiOnly) && (
                  <div className="space-y-3.5 pt-4 border-t border-gray-200 dark:border-[#2C3246]">
                    <div className="flex items-start justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-orange-500 shrink-0" />
                        <div>
                          <h3 className="text-sm font-bold text-gray-900 dark:text-white">
                            Info Produk &amp; Gaya Balasan
                          </h3>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            Data ini dipakai sebagai acuan jawaban agar tetap akurat dan maksimal
                            500 karakter.
                          </p>
                        </div>
                      </div>
                      <Switch
                        size="sm"
                        checked={ruleForm.aiEnabled}
                        onChange={(val) => setRuleForm((p) => ({ ...p, aiEnabled: val }))}
                        label="Aktif"
                      />
                    </div>

                    <div className="p-4 rounded-xl border border-gray-200/80 dark:border-[#2C3246] bg-gray-50/40 dark:bg-white/[0.02] space-y-3">
                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                          Nama Produk / Penawaran
                        </label>
                        <input
                          type="text"
                          value={ruleForm.productInfo.productName}
                          onChange={(e) => updateProductField({ productName: e.target.value })}
                          placeholder="Contoh: Ruang Ngonten Paket Lengkap"
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 font-medium"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                          Manfaat &amp; Solusi Utama
                        </label>
                        <textarea
                          rows={2}
                          value={ruleForm.productInfo.productSolution}
                          onChange={(e) => updateProductField({ productSolution: e.target.value })}
                          placeholder="Jelaskan masalah apa yang diselesaikan produk atau pembahasan postingan ini..."
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-y"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                            Info Harga / Paket
                          </label>
                          <textarea
                            rows={2}
                            value={ruleForm.productInfo.productPriceInfo}
                            onChange={(e) =>
                              updateProductField({ productPriceInfo: e.target.value })
                            }
                            placeholder="Contoh: Rp 149.000 sekali bayar, akses selamanya..."
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-y"
                          />
                        </div>

                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                            FAQ / Pertanyaan Umum
                          </label>
                          <textarea
                            rows={2}
                            value={ruleForm.productInfo.productFaq}
                            onChange={(e) => updateProductField({ productFaq: e.target.value })}
                            placeholder="Contoh: Bisa lewat HP, cocok untuk pemula, ada panduan..."
                            className="w-full px-3 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-y"
                          />
                        </div>
                      </div>

                      <div className="space-y-1">
                        <div className="flex items-center justify-between gap-2">
                          <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                            Batasan / Yang Tidak Termasuk
                          </label>
                          <span className="px-1.5 py-0.5 rounded text-[9px] font-bold bg-gray-200/80 dark:bg-white/10 text-gray-600 dark:text-gray-300">
                            Akurasi Fakta
                          </span>
                        </div>
                        <textarea
                          rows={2}
                          value={ruleForm.productInfo.productBoundaries}
                          onChange={(e) =>
                            updateProductField({ productBoundaries: e.target.value })
                          }
                          placeholder="Contoh: Tidak ada cicilan, produk digital tidak ada refund, tidak menjanjikan hasil instan..."
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 resize-y"
                        />
                      </div>

                      <div className="space-y-1">
                        <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                          Link Produk / CTA (Opsional)
                        </label>
                        <input
                          type="url"
                          value={ruleForm.aiCtaLink}
                          onChange={(e) => setRuleForm((p) => ({ ...p, aiCtaLink: e.target.value }))}
                          placeholder="https://lynk.id/..."
                          className="w-full px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs text-gray-900 dark:text-white placeholder:text-gray-400 focus:outline-none focus:ring-2 focus:ring-orange-500/20 font-medium"
                        />
                      </div>

                      <div className="pt-2 border-t border-gray-200/70 dark:border-[#2C3246] grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <CustomSelect
                          label="Gaya Bahasa"
                          value={ruleForm.aiTone}
                          onChange={(val) => setRuleForm((p) => ({ ...p, aiTone: val }))}
                          options={[
                            "Ramah & Natural",
                            "Santai Sesama Kreator",
                            "Profesional & Sopan",
                          ]}
                          size="sm"
                        />
                        <CustomSelect
                          label="Model Bahasa"
                          value={ruleForm.aiModel}
                          onChange={(val) => setRuleForm((p) => ({ ...p, aiModel: val }))}
                          options={[
                            { value: "openai/gpt-oss-120b", label: "OpenAI 120B (Natural)" },
                            { value: "openai/gpt-oss-20b", label: "OpenAI 20B (Cepat)" },
                            { value: "qwen/qwen3.8-27b", label: "Qwen 3.8 27B (Luwes)" },
                          ]}
                          size="sm"
                        />
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div className="sm:col-span-2 space-y-1">
                          <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                            Karakter / Gaya Akun
                          </label>
                          <input
                            type="text"
                            value={ruleForm.aiPersona}
                            onChange={(e) =>
                              setRuleForm((p) => ({ ...p, aiPersona: e.target.value }))
                            }
                            placeholder="Kreator ramah & membantu"
                            className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                          />
                        </div>
                        <div className="space-y-1">
                          <label className="block text-xs font-bold text-gray-800 dark:text-gray-200">
                            Maks Balas / User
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
                            className="w-full rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] px-3 py-2 text-xs text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-orange-500/20"
                          />
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Mobile Bottom Action Buttons */}
                <div className="lg:hidden flex items-center justify-end gap-2 pt-3 border-t border-gray-100 dark:border-[#2C3246]">
                  <button
                    type="button"
                    onClick={onClose}
                    className="px-3.5 py-2 rounded-xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] text-xs font-bold text-gray-700 dark:text-gray-200"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isPending || !ruleForm.name.trim()}
                    className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white text-xs font-bold disabled:opacity-50"
                  >
                    {isPending ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        <span>Menyimpan...</span>
                      </>
                    ) : (
                      <>
                        <Save className="w-3.5 h-3.5" />
                        <span>{isEditing ? "Simpan Perubahan" : "Buat Otomasi"}</span>
                      </>
                    )}
                  </button>
                </div>
              </form>
            </div>

            {/* RIGHT COLUMN: iPhone 16 Pro Threads Live Preview */}
            <ThreadsPhonePreview
              ruleForm={ruleForm}
              isPending={isPending}
              activeAgent={activeAgent}
              selectedPost={selectedPost}
              simInput={simInput}
              setSimInput={setSimInput}
              simLoading={simLoading}
              simResult={simResult}
              onRunSimulation={onRunSimulation}
              onClose={onClose}
              onSaveRule={onSaveRule}
            />
          </div>
        </div>
      </div>

      {/* MODAL POPUP: LIHAT SEMUA POSTINGAN (1:1 InstagramRuleStudioModal) */}
      {showAllPostsModal && (
        <div className="fixed inset-0 z-[150] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs animate-in fade-in duration-150">
          <div className="bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] rounded-2xl p-5 sm:p-6 max-w-2xl w-full shadow-2xl space-y-4">
            <div className="flex items-center justify-between pb-3 border-b border-gray-100 dark:border-[#2C3246]">
              <div>
                <h4 className="font-bold text-base text-gray-900 dark:text-white">
                  Pilih Postingan Threads
                </h4>
                <p className="text-xs text-gray-500 dark:text-gray-400 mt-0.5">
                  Pilih salah satu postingan dari akun Threads Anda untuk ditautkan ke otomasi ini.
                </p>
              </div>
              <button
                type="button"
                onClick={() => setShowAllPostsModal(false)}
                className="w-8 h-8 rounded-lg flex items-center justify-center text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer shrink-0"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="max-h-[65vh] overflow-y-auto pr-1 -mr-1">
              {threadsPosts.length === 0 ? (
                <div className="py-12 text-center text-xs text-gray-400">
                  Tidak ada postingan yang ditemukan di akun ini.
                </div>
              ) : (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-0.5">
                  {threadsPosts.map((post) => renderPostGridCard(post, false))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </>
  );
}
