"use client";

import React, { useEffect, useMemo, useState } from "react";
import {
  Bot,
  Check,
  Filter,
  MoreVertical,
  Pencil,
  Plus,
  Trash2,
  Unlink,
} from "lucide-react";
import { BackButton } from "@/components/ui/BackButton";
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
  filterStatus,
  setFilterStatus,
  isAdmin,
  onBackToPlatformHub,
  onOpenCreateAgentModal,
  onSelectAgent,
  onOpenEditAgentModal,
  onDisconnectAgent,
  onDeleteAgent,
  onRenewAgent,
}: ThreadsAgentListSectionProps) {
  const [isFilterOpen, setIsFilterOpen] = useState(false);
  const [activeDropdownAgentId, setActiveDropdownAgentId] = useState<string | null>(null);

  useEffect(() => {
    const handleOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest(".threads-agent-filter-dropdown")) {
        setIsFilterOpen(false);
      }
      if (!target.closest(".threads-agent-dropdown-menu")) {
        setActiveDropdownAgentId(null);
      }
    };
    document.addEventListener("mousedown", handleOutside);
    return () => document.removeEventListener("mousedown", handleOutside);
  }, []);

  const filteredAgents = useMemo(() => {
    return (agents || []).filter((ag) => {
      if (filterStatus === "LINKED") return Boolean(ag.isLinked);
      if (filterStatus === "UNLINKED") return !ag.isLinked;
      return true;
    });
  }, [agents, filterStatus]);

  return (
    <div className="animate-in fade-in duration-200 space-y-6">
      {/* Top Navigation / Breadcrumb to Hub */}
      <div>
        <BackButton onClick={onBackToPlatformHub} />
      </div>

      {/* Header & Actions Card (1:1 InstagramAgentListSection) */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border border-gray-200 dark:border-[#2C3246] rounded-2xl p-6 bg-white dark:bg-[#141B31] shadow-sm">
        <div className="mb-2 md:mb-0">
          <h1 className="text-xl md:text-2xl font-bold text-gray-900 dark:text-white mb-1">
            Threads Automation
          </h1>
          <p className="text-sm text-gray-500 dark:text-gray-400">
            Kelola asisten agen otomasi untuk akun Threads Anda. 1 Agen mewakili 1 akun Threads yang terhubung.
          </p>
        </div>

        <div className="flex items-center gap-2 mt-2 md:mt-0 w-full md:w-auto self-start sm:self-auto shrink-0">
          {/* Filter Dropdown */}
          <div className="relative threads-agent-filter-dropdown">
            <button
              type="button"
              onClick={() => setIsFilterOpen(!isFilterOpen)}
              className={`px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-bold flex items-center gap-2 transition-colors cursor-pointer ${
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
                  Status Koneksi
                </div>
                {(
                  [
                    { value: "ALL", label: "Semua Status" },
                    { value: "LINKED", label: "Terhubung Meta" },
                    { value: "UNLINKED", label: "Belum Terhubung" },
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

          {/* Tombol Buat Agen Baru */}
          <button
            type="button"
            onClick={onOpenCreateAgentModal}
            className="px-4 py-2.5 rounded-xl bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs sm:text-sm shadow-md shadow-orange-500/20 hover:shadow-orange-500/30 flex items-center justify-center gap-1.5 transition-all cursor-pointer shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>Buat Agen Baru</span>
          </button>
        </div>
      </div>

      {/* List Agen: Empty State vs Cards Grid */}
      {agents.length === 0 ? (
        <div className="w-full rounded-2xl border-2 border-dashed border-gray-200 dark:border-[#2C3246] p-8 sm:p-12 text-center bg-gray-50/50 dark:bg-white/[0.02] flex flex-col items-center justify-center">
          <div className="w-16 h-16 rounded-2xl bg-orange-500/10 text-orange-500 flex items-center justify-center mb-4 shadow-sm">
            <Bot className="w-8 h-8" />
          </div>
          <h3 className="text-lg sm:text-xl font-bold text-gray-900 dark:text-white mb-2">
            Belum Ada Agen Otomasi
          </h3>
          <p className="text-sm text-gray-500 dark:text-gray-400 max-w-md mx-auto leading-relaxed">
            Buat agen pertama Anda untuk menghubungkan akun Threads dan mengotomasi balasan komentar secara cerdas dan efisien.
          </p>
        </div>
      ) : filteredAgents.length === 0 ? (
        <div className="w-full rounded-2xl border border-gray-200 dark:border-[#2C3246] p-8 text-center bg-white dark:bg-[#141B31] shadow-sm">
          <p className="text-sm text-gray-500 dark:text-gray-400 mb-4">
            Tidak ada agen dengan status filter yang dipilih.
          </p>
          <button
            type="button"
            onClick={() => setFilterStatus("ALL")}
            className="text-xs font-bold text-orange-500 hover:underline cursor-pointer"
          >
            Reset Filter
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-4 sm:gap-5">
          {filteredAgents.map((agent: any) => (
            <div
              key={agent.id}
              role="button"
              tabIndex={0}
              onClick={() => {
                if (agent.isExpired && !isAdmin) {
                  onRenewAgent(agent);
                  return;
                }
                onSelectAgent(agent.id);
              }}
              onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                  if (agent.isExpired && !isAdmin) {
                    onRenewAgent(agent);
                    return;
                  }
                  onSelectAgent(agent.id);
                }
              }}
              className="group relative flex items-center justify-between rounded-[16px] sm:rounded-[20px] border-2 border-gray-200 dark:border-[#2C3246] p-4 sm:p-5 text-left transition-all duration-200 cursor-pointer overflow-hidden bg-white dark:bg-[#141B31] hover:border-rn-accent dark:hover:border-orange-500/50 hover:shadow-xl hover:-translate-y-1 hover:shadow-gray-200 dark:hover:shadow-black/50 gap-4 sm:gap-6"
            >
              {/* Sisi Kiri & Tengah: Avatar + Informasi */}
              <div className="flex items-center gap-3.5 sm:gap-4 min-w-0 flex-1">
                <div className="relative shrink-0">
                  {agent.isLinked ? (
                    <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-full border border-gray-200 dark:border-[#2C3246] bg-gray-100 dark:bg-[#0A1128] overflow-hidden flex items-center justify-center shadow-2xs">
                      {agent.profilePicUrl ? (
                        <img
                          src={agent.profilePicUrl}
                          alt={agent.name}
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            (e.currentTarget as HTMLElement).style.display = "none";
                          }}
                        />
                      ) : (
                        <div className="w-full h-full bg-[#f43f5e] text-white font-extrabold flex items-center justify-center text-center p-1.5 text-[11px] sm:text-xs leading-tight select-none">
                          {agent.name.toUpperCase()}
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center">
                      <ThreadsIcon className="w-12 h-12 sm:w-14 sm:h-14 text-gray-800 dark:text-gray-200" />
                    </div>
                  )}
                </div>

                {/* Detail Info: Nama, Deskripsi, Status */}
                <div className="min-w-0 flex-1">
                  <h3
                    className="font-bold text-base sm:text-lg text-gray-900 dark:text-white leading-tight group-hover:text-rn-accent transition-colors"
                    title={agent.name}
                  >
                    {agent.name}
                  </h3>
                  <p className="text-xs sm:text-sm text-gray-500 dark:text-gray-400 leading-normal mt-1">
                    {agent.isLinked
                      ? "Otomatisasi komentar Threads aktif 24/7"
                      : agent.boundUsername
                      ? `Terkunci untuk akun @${agent.boundUsername}`
                      : "Silahkan untuk hubungkan akun Threads anda"}
                  </p>
                  <div className="mt-1 sm:mt-1.5">
                    {agent.isExpired && !isAdmin ? (
                      <span className="text-xs sm:text-sm font-semibold text-rose-500 dark:text-rose-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-rose-500 animate-pulse" />
                        Masa Aktif Berakhir{" "}
                        {agent.expiredAt
                          ? `(${new Date(agent.expiredAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })})`
                          : ""}
                      </span>
                    ) : agent.isLinked ? (
                      <div className="flex flex-col gap-0.5">
                        <span className="text-xs sm:text-sm font-semibold text-emerald-600 dark:text-emerald-400">
                          Terhubung
                        </span>
                        {agent.expiredAt && (
                          <span className="text-[11px] sm:text-xs text-gray-500 dark:text-gray-400 font-normal">
                            (Aktif s/d{" "}
                            {new Date(agent.expiredAt).toLocaleDateString("id-ID", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                            )
                          </span>
                        )}
                      </div>
                    ) : agent.boundUsername ? (
                      <span className="text-xs sm:text-sm font-semibold text-amber-600 dark:text-amber-400">
                        Terputus (Terkunci @{agent.boundUsername})
                      </span>
                    ) : (
                      <span className="text-xs sm:text-sm font-semibold text-gray-400 dark:text-gray-500">
                        Belum Terhubung
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* Sisi Kanan: Menu Titik Tiga (Atas) & Tombol Buka (Bawah) */}
              <div className="flex flex-col items-end justify-between self-stretch shrink-0 py-0.5 pl-2 sm:pl-3">
                <div
                  className="relative threads-agent-dropdown-menu"
                  onClick={(e) => e.stopPropagation()}
                >
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setActiveDropdownAgentId(
                        activeDropdownAgentId === agent.id ? null : agent.id
                      );
                    }}
                    className="p-1 rounded-md text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-white/5 transition-colors cursor-pointer"
                    title="Opsi Agen"
                  >
                    <MoreVertical className="w-4 h-4 text-gray-500 dark:text-gray-400" />
                  </button>

                  {activeDropdownAgentId === agent.id && (
                    <div className="absolute right-0 top-full mt-1 w-48 rounded-xl bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] shadow-xl py-1 z-30 animate-in fade-in zoom-in-95">
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          setActiveDropdownAgentId(null);
                          onOpenEditAgentModal(agent);
                        }}
                        className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-gray-700 dark:text-gray-200 hover:bg-gray-50 dark:hover:bg-white/5 cursor-pointer text-left transition-colors"
                      >
                        <Pencil className="w-3.5 h-3.5 text-gray-500" />
                        <span>Ubah Nama Agen</span>
                      </button>

                      {agent.isLinked && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveDropdownAgentId(null);
                            onDisconnectAgent(agent);
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-500/10 cursor-pointer text-left"
                        >
                          <Unlink className="w-3.5 h-3.5" />
                          <span>Putuskan Koneksi</span>
                        </button>
                      )}

                      {agent.boundThreadsUserId && !isAdmin ? (
                        <div className="px-3.5 py-2 text-[10px] text-gray-400 dark:text-gray-500 italic border-t border-gray-100 dark:border-[#2C3246]">
                          Terkunci permanen ke @{agent.boundUsername || agent.username}
                        </div>
                      ) : (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setActiveDropdownAgentId(null);
                            onDeleteAgent(agent);
                          }}
                          className="w-full flex items-center gap-2.5 px-3.5 py-2 text-xs font-semibold text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-500/10 border-t border-gray-100 dark:border-[#2C3246] cursor-pointer text-left"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                          <span>Hapus Agen</span>
                        </button>
                      )}
                    </div>
                  )}
                </div>

                {/* Tombol Buka / Perpanjang */}
                {agent.isExpired && !isAdmin ? (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onRenewAgent(agent);
                    }}
                    className="whitespace-nowrap shrink-0 bg-orange-500 hover:bg-orange-600 text-white rounded-lg px-3.5 py-1.5 sm:py-2 text-xs sm:text-sm font-bold shadow-sm shadow-orange-500/20 transition-all cursor-pointer"
                  >
                    Perpanjang
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onSelectAgent(agent.id);
                    }}
                    className="whitespace-nowrap shrink-0 bg-[#f97316] hover:bg-[#ea580c] dark:bg-[#f97316] dark:hover:bg-[#fb923c] text-white rounded-lg px-4 py-1.5 sm:py-2 text-xs sm:text-sm font-bold shadow-sm shadow-orange-500/20 transition-all cursor-pointer"
                  >
                    Buka
                  </button>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
