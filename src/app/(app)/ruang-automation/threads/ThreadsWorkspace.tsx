"use client";

import React, { useEffect, useState, useTransition } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import useSWR from "swr";
import { AlertCircle, Bot, Plus, Save } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Input } from "@/components/ui/Input";
import { Modal } from "@/components/ui/Modal";
import { ThreadsIcon } from "../components/AutomationIcons";
import { ThreadsAgentListSection } from "./ThreadsAgentListSection";
import { ThreadsStudioSection } from "./ThreadsStudioSection";
import {
  createThreadsAgentAction,
  deleteThreadsAgentAction,
  disconnectThreadsAccountAction,
  getThreadsAutomationDataAction,
  updateThreadsAgentAction,
} from "@/app/actions/threadsAutomation";

interface ThreadsWorkspaceProps {
  initialData: any;
  isLoggedIn: boolean;
  isAdmin: boolean;
  isProThreads: boolean;
  isThreadsProOnly: boolean;
  onBackToPlatformHub: () => void;
  showToast: (type: "success" | "error" | "info", message: string) => void;
  onRequestConfirm: (opts: {
    title: string;
    description: string;
    confirmText?: string;
    onConfirm: () => Promise<void> | void;
  }) => void;
}

export function ThreadsWorkspace({
  initialData,
  isLoggedIn,
  isAdmin,
  isProThreads,
  isThreadsProOnly,
  onBackToPlatformHub,
  showToast,
  onRequestConfirm,
}: ThreadsWorkspaceProps) {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedAgentId, setSelectedAgentId] = useState<string | null>(null);
  const [filterStatus, setFilterStatus] = useState<"ALL" | "LINKED" | "UNLINKED">("ALL");
  const [isPending, startTransition] = useTransition();

  // Modals
  const [isCreateAgentOpen, setIsCreateAgentOpen] = useState(false);
  const [newAgentName, setNewAgentName] = useState("");
  const [editAgentData, setEditAgentData] = useState<{ id: string; name: string } | null>(null);
  const [editAgentName, setEditAgentName] = useState("");
  const [isPayToCreateModalOpen, setIsPayToCreateModalOpen] = useState(false);
  const [renewAgentModalData, setRenewAgentModalData] = useState<any | null>(null);

  // Gunakan kunci tunggal "threadsAutomation" agar cocok 1:1 dengan preload AppShellLayout
  // dan tampil instan 0ms saat membuka Agen maupun kartu Aturan.
  const { data, mutate } = useSWR(
    isLoggedIn ? "threadsAutomation" : null,
    () => getThreadsAutomationDataAction(selectedAgentId || undefined),
    {
      fallbackData: initialData || undefined,
      keepPreviousData: true,
      revalidateOnFocus: false,
      revalidateIfStale: true,
      dedupingInterval: 5000,
    }
  );

  const resolvedData = data || initialData || {
    agents: [],
    agentLimit: 1,
    account: null,
    rules: [],
    logs: [],
    rulesByAccount: {},
    logsByAccount: {},
    stats: {
      totalReplies: 0,
      keywordReplies: 0,
      aiReplies: 0,
      failedReplies: 0,
      successRate: "100%",
    },
    statsByAccount: {},
    quota: { quotaUsage: 0, quotaTotal: 250, replyQuotaUsage: 0, replyQuotaTotal: 1000 },
  };

  const agents: any[] = resolvedData.agents || [];
  const agentLimit: number = resolvedData.agentLimit || 1;
  const activeAgent =
    agents.find((a) => a.id === selectedAgentId) || resolvedData.account || null;
  const activeRules =
    (activeAgent?.id && resolvedData.rulesByAccount?.[activeAgent.id]) ||
    resolvedData.rules ||
    [];
  const activeLogs =
    (activeAgent?.id && resolvedData.logsByAccount?.[activeAgent.id]) ||
    resolvedData.logs ||
    [];
  const activeStats =
    (activeAgent?.id && resolvedData.statsByAccount?.[activeAgent.id]) ||
    resolvedData.stats;

  // Handle OAuth redirect feedback & initial agentId
  useEffect(() => {
    const agentParam = searchParams.get("agentId");
    if (agentParam) {
      setSelectedAgentId(agentParam);
    }

    const connected = searchParams.get("connected");
    const username = searchParams.get("username");
    const err = searchParams.get("error");

    if (connected === "true") {
      showToast(
        "success",
        username ? `Akun Threads @${username} berhasil terhubung!` : "Akun Threads berhasil terhubung!"
      );
      mutate();
      if (typeof window !== "undefined") {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("connected");
        cleanUrl.searchParams.delete("username");
        window.history.replaceState(null, "", cleanUrl.toString());
      }
    } else if (err) {
      const boundUser = searchParams.get("boundUsername");
      const msg =
        err === "account_mismatch"
          ? `Slot ini terkunci untuk akun @${boundUser || "sebelumnya"}.`
          : err === "agent_limit_reached"
          ? "Slot akun Threads Anda sudah penuh. Beli paket tambahan untuk menambah akun."
          : err === "threads_license_expired"
          ? "Masa aktif Paket PRO Threads Anda telah berakhir."
          : decodeURIComponent(err);
      showToast("error", msg);
      if (typeof window !== "undefined") {
        const cleanUrl = new URL(window.location.href);
        cleanUrl.searchParams.delete("error");
        cleanUrl.searchParams.delete("boundUsername");
        cleanUrl.searchParams.delete("attemptedUsername");
        window.history.replaceState(null, "", cleanUrl.toString());
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [searchParams]);

  const handleSelectAgent = (agentId: string) => {
    setSelectedAgentId(agentId);
    if (typeof window !== "undefined") {
      const url = new URL(window.location.href);
      url.searchParams.set("platform", "threads");
      url.searchParams.set("agentId", agentId);
      window.history.pushState(null, "", url.toString());
      window.dispatchEvent(new Event("app-shallow-navigate"));
    }
  };

  const handleOpenCreateAgentModal = () => {
    if (!isLoggedIn) {
      window.dispatchEvent(new Event("app-loading-start"));
      if (isThreadsProOnly) {
        router.push("/?pricing=true&cat=threads");
      } else {
        router.push(`/login?redirect=${encodeURIComponent("/ruang-automation?platform=threads")}`);
      }
      return;
    }

    if (!isProThreads && !isAdmin) {
      window.dispatchEvent(new Event("app-loading-start"));
      router.push("/?pricing=true&cat=threads");
      return;
    }

    if (!isAdmin && agents.length >= agentLimit) {
      setIsPayToCreateModalOpen(true);
      return;
    }

    setNewAgentName("");
    setIsCreateAgentOpen(true);
  };

  const handleCreateAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newAgentName.trim()) {
      showToast("error", "Nama agen Threads wajib diisi.");
      return;
    }

    startTransition(async () => {
      const res = await createThreadsAgentAction({ name: newAgentName.trim() });
      if (res.success && res.agent) {
        showToast("success", `Agen "${newAgentName.trim()}" berhasil dibuat!`);
        setIsCreateAgentOpen(false);
        setNewAgentName("");
        await mutate();
        handleSelectAgent(res.agent.id);
      } else if (res.error === "payment_required") {
        showToast("info", res.message || "Silakan perpanjang paket atau tambah slot terlebih dahulu.");
        setIsCreateAgentOpen(false);
        window.dispatchEvent(new Event("app-loading-start"));
        router.push("/?pricing=true&cat=threads");
      } else {
        showToast("error", res.error || "Gagal membuat agen Threads.");
      }
    });
  };

  const handleSaveEditAgent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editAgentData || !editAgentName.trim()) return;
    startTransition(async () => {
      const res = await updateThreadsAgentAction({
        agentId: editAgentData.id,
        name: editAgentName.trim(),
      });
      if (res.success) {
        showToast("success", "Nama agen Threads diperbarui!");
        setEditAgentData(null);
        await mutate();
      } else {
        showToast("error", res.error || "Gagal memperbarui nama agen.");
      }
    });
  };

  const handleDisconnectAgent = (agent: any) => {
    onRequestConfirm({
      title: "Putuskan Koneksi Akun Threads?",
      description: `Automasi komentar untuk @${agent.username || agent.name} akan berhenti hingga dihubungkan ulang.`,
      confirmText: "Putuskan",
      onConfirm: async () => {
        const res = await disconnectThreadsAccountAction(agent.id);
        if (res.success) {
          showToast("success", "Koneksi Threads diputuskan.");
          await mutate();
        } else {
          showToast("error", res.error || "Gagal memutuskan koneksi.");
        }
      },
    });
  };

  const handleDeleteAgent = (agent: any) => {
    onRequestConfirm({
      title: "Hapus Agen Threads?",
      description: `Hapus slot agen "${agent.name}" secara permanen?`,
      confirmText: "Hapus",
      onConfirm: async () => {
        const res = await deleteThreadsAgentAction(agent.id);
        if (res.success) {
          showToast("success", "Agen Threads dihapus.");
          if (selectedAgentId === agent.id) setSelectedAgentId(null);
          await mutate();
        } else {
          showToast("error", res.error || "Gagal menghapus agen Threads.");
        }
      },
    });
  };

  return (
    <>
      {!selectedAgentId || !activeAgent ? (
        <ThreadsAgentListSection
          agents={agents}
          agentLimit={agentLimit}
          filterStatus={filterStatus}
          setFilterStatus={setFilterStatus}
          isAdmin={isAdmin}
          isProThreads={isProThreads}
          onBackToPlatformHub={onBackToPlatformHub}
          onOpenCreateAgentModal={handleOpenCreateAgentModal}
          onSelectAgent={handleSelectAgent}
          onOpenEditAgentModal={(ag) => {
            setEditAgentData({ id: ag.id, name: ag.name });
            setEditAgentName(ag.name);
          }}
          onDisconnectAgent={handleDisconnectAgent}
          onDeleteAgent={handleDeleteAgent}
          onRenewAgent={(ag) => setRenewAgentModalData(ag)}
        />
      ) : (
        <ThreadsStudioSection
          key={activeAgent.id}
          activeAgent={activeAgent}
          rules={activeRules}
          logs={activeLogs}
          stats={activeStats}
          quota={resolvedData.quota}
          isAdmin={isAdmin}
          isProThreads={isProThreads}
          onBackToAgents={() => {
            setSelectedAgentId(null);
            if (typeof window !== "undefined") {
              const url = new URL(window.location.href);
              url.searchParams.delete("agentId");
              window.history.pushState(null, "", url.toString());
            }
          }}
          onMutate={() => mutate()}
          showToast={showToast}
          onRenewAgent={(ag) => setRenewAgentModalData(ag)}
          onRequestConfirm={onRequestConfirm}
        />
      )}

      {/* Create Agent Modal */}
      <Modal
        isOpen={isCreateAgentOpen}
        onClose={() => setIsCreateAgentOpen(false)}
        title="Buat Agen Baru"
        description="Beri nama untuk agen otomasi akun Threads Anda."
        icon={
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <ThreadsIcon className="w-5 h-5" />
          </div>
        }
      >
        <form onSubmit={handleCreateAgent} className="space-y-4">
          <Input
            label="Nama Agen"
            value={newAgentName}
            onChange={(e) => setNewAgentName(e.target.value)}
            placeholder="Misal: Agen Ruang Creative, Agen Brand Threads"
            autoFocus
            required
          />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-[#2C3246]">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setIsCreateAgentOpen(false)}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isPending || !newAgentName.trim()}
              isLoading={isPending}
              icon={<Plus className="w-3.5 h-3.5" />}
            >
              Buat Agen
            </Button>
          </div>
        </form>
      </Modal>

      {/* Edit Agent Modal */}
      <Modal
        isOpen={Boolean(editAgentData)}
        onClose={() => setEditAgentData(null)}
        title="Ubah Nama Agen"
        description="Perbarui nama panggilan untuk agen ini."
      >
        <form onSubmit={handleSaveEditAgent} className="space-y-4">
          <Input
            label="Nama Agen"
            value={editAgentName}
            onChange={(e) => setEditAgentName(e.target.value)}
            required
          />
          <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-[#2C3246]">
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setEditAgentData(null)}
              disabled={isPending}
            >
              Batal
            </Button>
            <Button
              type="submit"
              variant="primary"
              size="sm"
              disabled={isPending || !editAgentName.trim()}
              isLoading={isPending}
              icon={<Save className="w-3.5 h-3.5" />}
            >
              Simpan
            </Button>
          </div>
        </form>
      </Modal>

      {/* Quota Full Modal */}
      <Modal
        isOpen={isPayToCreateModalOpen}
        onClose={() => setIsPayToCreateModalOpen(false)}
        title="Slot Akun Threads Penuh"
        description="Tambah slot akun baru dengan berlangganan Paket PRO Threads."
        icon={
          <div className="w-9 h-9 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center">
            <Bot className="w-5 h-5" />
          </div>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-orange-50/60 dark:bg-orange-950/20 border border-orange-100 dark:border-orange-900/30 text-xs sm:text-sm text-gray-700 dark:text-gray-300 leading-relaxed">
            <ul className="list-disc pl-4 space-y-1.5">
              <li>1 Paket PRO Threads mencakup <strong>1 slot akun Threads</strong> aktif.</li>
              <li>Akun yang telah ditautkan terkunci pada slot tersebut untuk menjaga integritas webhook.</li>
              <li>Untuk menambah akun Threads ke-2 dan seterusnya, beli paket PRO Threads tambahan.</li>
            </ul>
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-[#2C3246]">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => setIsPayToCreateModalOpen(false)}
            >
              Batal
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setIsPayToCreateModalOpen(false);
                window.dispatchEvent(new Event("app-loading-start"));
                router.push("/?pricing=true&cat=threads");
              }}
            >
              Beli Paket Threads
            </Button>
          </div>
        </div>
      </Modal>

      {/* Renew Expired Agent Modal */}
      <Modal
        isOpen={Boolean(renewAgentModalData)}
        onClose={() => setRenewAgentModalData(null)}
        title="Perpanjang Masa Aktif Agen Threads"
        description={`Masa aktif untuk "${renewAgentModalData?.name || "Threads"}" telah berakhir.`}
        icon={
          <div className="w-9 h-9 rounded-xl bg-amber-500/10 text-amber-500 flex items-center justify-center">
            <AlertCircle className="w-5 h-5" />
          </div>
        }
      >
        <div className="space-y-4">
          <div className="p-4 rounded-xl bg-amber-50/60 dark:bg-amber-950/20 border border-amber-200/60 dark:border-amber-900/40 text-xs sm:text-sm text-gray-700 dark:text-gray-300">
            Seluruh aturan keyword dan AI Reply untuk akun{" "}
            <strong>@{renewAgentModalData?.username || "threads"}</strong> tetap aman tersimpan dan langsung aktif kembali begitu Anda perpanjang paket.
          </div>
          <div className="flex justify-end gap-2.5 pt-3 border-t border-gray-100 dark:border-[#2C3246]">
            <Button
              variant="secondary"
              size="sm"
              onClick={() => {
                const ag = renewAgentModalData;
                setRenewAgentModalData(null);
                if (ag) handleSelectAgent(ag.id);
              }}
            >
              Lihat Pengaturan
            </Button>
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                setRenewAgentModalData(null);
                window.dispatchEvent(new Event("app-loading-start"));
                router.push("/?pricing=true&cat=threads");
              }}
            >
              Perpanjang Paket Threads
            </Button>
          </div>
        </div>
      </Modal>
    </>
  );
}
