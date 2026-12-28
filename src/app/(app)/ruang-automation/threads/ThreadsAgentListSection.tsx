"use client";

import React, { useMemo, useState } from "react";
import Link from "next/link";
import {
  Plus,
  Pencil,
  Trash2,
  Unlink,
  MoreVertical,
  Lock,
  Sparkles,
  CheckCircle2,
  Clock,
  SlidersHorizontal,
} from "lucide-react";
import { BackButton } from "@/components/ui/BackButton";
import { Button } from "@/components/ui/Button";
import { ThreadsIcon } from "../components/AutomationIcons";

interface ThreadsAgentListSectionProps {
  agents: any[];
  agentLimit: number;
  filterStatus: "ALL" | "LINKED" | "UNLINKED";
  setFilterStatus: (val: "ALL" | "LINKED" | "UNLINKED") => void;
  isAdmin: boolean;
  isProThreads: boolean;
  onBackToPlatformHub: () => void;
  onOpenCreateAgentModal: () => void;
  onSelectAgent: (agentId: string) => void;
  onOpenEditAgentModal: (agent: any) => void;
  onDisconnectAgent: (agent: any) => void;
  onDeleteAgent: (agent: any) => void;
  onRenewAgent: (agent: any) => void;
}

export function ThreadsAgentListSection({
  agents,
  agentLimit,
  filterStatus,
  setFilterStatus,
  isAdmin,
  isProThreads,
  onBackToPlatformHub,
  onOpenCreateAgentModal,
  onSelectAgent,
  onOpenEditAgentModal,
  onDisconnectAgent,
  onDeleteAgent,
  onRenewAgent,
}: ThreadsAgentListSectionProps) {
  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);

  const filteredAgents = useMemo(() => {
    return (agents || []).filter((ag) => {
      if (filterStatus === "LINKED") return Boolean(ag.isLinked);
      if (filterStatus === "UNLINKED") return !ag.isLinked;
      return true;
    });
  }, [agents, filterStatus]);

  return (
    <div
      className="space-y-6 animate-in fade-in duration-200"
      onClick={() => setOpenDropdownId(null)}
    >
      {/* Back to Hub */}
      <div>
        <BackButton onClick={onBackToPlatformHub} title="Kembali ke Pilih Platform" />
      </div>

      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-gray-100 dark:bg-[#1E2746] text-gray-800 dark:text-gray-200 text-xs font-semibold">
            <ThreadsIcon className="w-3.5 h-3.5" />
            <span>Meta Threads API</span>
          </div>
          <h1 className="text-2xl md:text-3xl font-bold font-heading text-gray-900 dark:text-white tracking-tight">
            Threads Automation
          </h1>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-xl">
            Balas komentar utas Threads otomatis 24/7 menggunakan Hybrid Keyword & Groq AI Smart Reply.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <div className="px-3 py-2 rounded-xl bg-gray-100 dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] text-xs font-semibold text-gray-700 dark:text-gray-300">
            Slot: {agents.length} / {isAdmin ? "∞" : agentLimit}
          </div>

          <Button
            variant="primary"
            size="md"
            onClick={onOpenCreateAgentModal}
            icon={<Plus className="w-4 h-4" />}
          >
            Tambah Agen
          </Button>
        </div>
      </div>

      {/* Filter Bar */}
      {agents.length > 0 && (
        <div className="flex items-center justify-between gap-3 flex-wrap">
          <div className="inline-flex items-center gap-1 p-1 rounded-xl bg-gray-100 dark:bg-[#0A1128] border border-gray-200 dark:border-[#2C3246]">
            {(
              [
                { id: "ALL", label: `Semua (${agents.length})` },
                {
                  id: "LINKED",
                  label: `Terhubung (${agents.filter((a) => a.isLinked).length})`,
                },
                {
                  id: "UNLINKED",
                  label: `Belum Konek (${agents.filter((a) => !a.isLinked).length})`,
                },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setFilterStatus(tab.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-semibold transition-all cursor-pointer ${
                  filterStatus === tab.id
                    ? "bg-white dark:bg-[#141B31] text-gray-900 dark:text-white shadow-xs"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white"
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>

          {!isProThreads && !isAdmin && (
            <Link
              href="/?pricing=true&cat=threads"
              className="text-xs font-bold text-orange-500 hover:underline flex items-center gap-1"
            >
              <Sparkles className="w-3.5 h-3.5" />
              Perpanjang / Tambah Slot Threads →
            </Link>
          )}
        </div>
      )}

      {/* Agent Cards or Empty State */}
      {filteredAgents.length === 0 ? (
        <div className="rounded-2xl border-2 border-dashed border-gray-200 dark:border-[#2C3246] p-8 sm:p-12 text-center bg-white dark:bg-[#141B31] flex flex-col items-center justify-center">
          <div className="w-14 h-14 rounded-2xl bg-gray-100 dark:bg-[#1E2746] text-gray-900 dark:text-white flex items-center justify-center mb-4">
            <ThreadsIcon className="w-7 h-7" />
          </div>
          <h3 className="text-lg font-bold text-gray-900 dark:text-white mb-1.5">
            {agents.length === 0
              ? "Belum Ada Agen Threads"
              : "Tidak Ada Agen Pada Filter Ini"}
          </h3>
          <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto leading-relaxed mb-5">
            {agents.length === 0
              ? "Buat agen pertama Anda lalu sambungkan profil Threads resmi melalui OAuth Meta atau Token Uji Coba."
              : "Coba ubah filter status di atas atau tambah agen baru untuk akun Threads lainnya."}
          </p>
          {agents.length === 0 && (
            <Button
              variant="primary"
              size="md"
              onClick={onOpenCreateAgentModal}
              icon={<Plus className="w-4 h-4" />}
            >
              Buat Agen Threads Pertama
            </Button>
          )}
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5">
          {filteredAgents.map((ag) => {
            const canDelete =
              !ag.isLinked && (isAdmin || !ag.boundThreadsUserId);
            const isDropdownOpen = openDropdownId === ag.id;

            return (
              <div
                key={ag.id}
                role="button"
                tabIndex={0}
                onClick={() => onSelectAgent(ag.id)}
                onKeyDown={(e) => {
                  if (e.key === "Enter" || e.key === " ") onSelectAgent(ag.id);
                }}
                className="group relative rounded-2xl border border-gray-200 dark:border-[#2C3246] bg-white dark:bg-[#141B31] p-5 shadow-xs hover:border-orange-500/50 hover:shadow-md transition-all cursor-pointer flex flex-col justify-between gap-4"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3.5 min-w-0">
                    <div className="w-13 h-13 rounded-full border border-gray-200 dark:border-[#2C3246] bg-gray-100 dark:bg-[#0A1128] overflow-hidden flex items-center justify-center shrink-0">
                      {ag.profilePicUrl ? (
                        <img
                          src={ag.profilePicUrl}
                          alt={ag.username || ag.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <ThreadsIcon className="w-6 h-6 text-gray-800 dark:text-gray-200" />
                      )}
                    </div>

                    <div className="min-w-0">
                      <h3 className="font-bold text-base text-gray-900 dark:text-white truncate group-hover:text-orange-500 transition-colors">
                        {ag.name}
                      </h3>
                      <p className="text-xs text-gray-500 dark:text-gray-400 truncate mt-0.5">
                        {ag.isLinked
                          ? `@${ag.username}`
                          : ag.boundUsername
                          ? `Terputus (Terkunci @${ag.boundUsername})`
                          : "Belum terhubung ke Threads"}
                      </p>
                      <div className="flex flex-wrap items-center gap-1.5 mt-2">
                        {ag.isExpired && !isAdmin ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                            <Clock className="w-3 h-3" /> Kadaluarsa
                          </span>
                        ) : ag.isLinked ? (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border border-emerald-500/20">
                            <CheckCircle2 className="w-3 h-3" /> Terhubung
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-bold bg-gray-100 dark:bg-white/10 text-gray-500 dark:text-gray-400">
                            Belum Konek
                          </span>
                        )}

                        {ag.boundThreadsUserId && (
                          <span
                            title={`Slot terkunci untuk @${ag.boundUsername || "akun"}`}
                            className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-gray-100 dark:bg-[#0A1128] text-gray-500 dark:text-gray-400 border border-gray-200 dark:border-[#2C3246]"
                          >
                            <Lock className="w-2.5 h-2.5" />@{ag.boundUsername || "locked"}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Dropdown Menu */}
                  <div
                    className="relative shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      setOpenDropdownId(isDropdownOpen ? null : ag.id);
                    }}
                  >
                    <button
                      type="button"
                      className="p-2 rounded-xl text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-[#1E2746] transition-colors cursor-pointer"
                      aria-label="Opsi Agen"
                    >
                      <MoreVertical className="w-4 h-4" />
                    </button>

                    {isDropdownOpen && (
                      <div
                        className="absolute right-0 top-10 w-44 rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] shadow-xl py-1.5 z-30"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          type="button"
                          onClick={() => {
                            setOpenDropdownId(null);
                            onOpenEditAgentModal(ag);
                          }}
                          className="w-full px-3.5 py-2 text-left text-xs font-medium text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-[#1E2746] flex items-center gap-2 cursor-pointer"
                        >
                          <Pencil className="w-3.5 h-3.5" /> Ubah Nama
                        </button>
                        {ag.isLinked && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenDropdownId(null);
                              onDisconnectAgent(ag);
                            }}
                            className="w-full px-3.5 py-2 text-left text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 cursor-pointer"
                          >
                            <Unlink className="w-3.5 h-3.5" /> Putuskan Koneksi
                          </button>
                        )}
                        {canDelete && (
                          <button
                            type="button"
                            onClick={() => {
                              setOpenDropdownId(null);
                              onDeleteAgent(ag);
                            }}
                            className="w-full px-3.5 py-2 text-left text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 flex items-center gap-2 cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" /> Hapus Agen
                          </button>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Expiry Notice or Footer Stats */}
                {ag.isExpired && !isAdmin ? (
                  <div
                    onClick={(e) => e.stopPropagation()}
                    className="p-3 rounded-xl bg-amber-50/70 dark:bg-amber-950/20 border border-amber-200 dark:border-amber-900/40 flex items-center justify-between gap-2"
                  >
                    <span className="text-[11px] font-medium text-amber-800 dark:text-amber-300">
                      Masa aktif berakhir. Automasi dijeda.
                    </span>
                    <button
                      type="button"
                      onClick={() => onRenewAgent(ag)}
                      className="px-3 py-1 rounded-lg bg-orange-500 hover:bg-orange-600 text-white text-[11px] font-bold shrink-0 cursor-pointer"
                    >
                      Perpanjang
                    </button>
                  </div>
                ) : (
                  <div className="pt-3 border-t border-gray-100 dark:border-[#2C3246] flex items-center justify-between text-xs text-gray-500 dark:text-gray-400">
                    <span>
                      {ag.rulesCount || 0} aturan · {ag.stats?.totalReplies || 0} balasan
                    </span>
                    <span className="inline-flex items-center gap-1 font-bold text-orange-500">
                      <SlidersHorizontal className="w-3.5 h-3.5" /> Kelola →
                    </span>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
