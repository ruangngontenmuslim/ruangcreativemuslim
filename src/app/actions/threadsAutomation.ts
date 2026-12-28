"use server";

import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath, revalidateTag as nextRevalidateTag, unstable_cache, updateTag } from "next/cache";
import {
  getThreadsProfile,
  getThreadsUserPosts,
  getThreadsPublishingQuota,
  publishThreadsReply,
  manageThreadsReplyVisibility,
} from "@/lib/threadsApi";
import { evaluateThreadsRuleResponse } from "@/lib/ai/threadsAiReply";
import { isAdminEmail, isAdminUser } from "@/lib/admin";

function invalidateThreadsCache() {
  try {
    updateTag("threads-automation");
  } catch {}
  try {
    (nextRevalidateTag as any)("threads-automation", "default");
  } catch {
    try {
      (nextRevalidateTag as any)("threads-automation");
    } catch {}
  }
}

async function assertProThreads(userId: string, email?: string | null, agentId?: string) {
  if (isAdminEmail(email)) return true;

  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: { role: true, proThreadsExpiredAt: true },
  });

  if (isAdminUser(user)) return true;

  const now = new Date();
  const hasUserLicense = Boolean(
    user?.proThreadsExpiredAt && new Date(user.proThreadsExpiredAt) > now
  );
  if (hasUserLicense) return true;

  if (agentId) {
    const acc = await prisma.threadsAccount.findFirst({
      where: { id: agentId, userId },
      select: { expiredAt: true },
    });
    if (acc?.expiredAt && new Date(acc.expiredAt) > now) return true;
  }

  throw new Error(
    "Masa aktif Paket PRO Threads Anda telah berakhir atau belum aktif. Silakan perpanjang paket untuk mengelola aturan."
  );
}

const DEFAULT_THREADS_QUOTA = {
  quotaUsage: 0,
  quotaTotal: 250,
  replyQuotaUsage: 0,
  replyQuotaTotal: 1000,
};

const getCachedFreshThreadsData = unstable_cache(
  async (userId: string, isAdmin: boolean, targetAgentId?: string) => {
    const [userRecord, accounts] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { role: true, threadsAgentLimit: true, proThreadsExpiredAt: true },
      }),
      prisma.threadsAccount.findMany({
        where: { userId },
        orderBy: { createdAt: "asc" },
        include: {
          _count: {
            select: { rules: true, logs: true },
          },
        },
      }),
    ]);

    const userIsAdmin = isAdmin || isAdminUser(userRecord);
    const agentLimit = userIsAdmin ? 999 : Math.max(1, userRecord?.threadsAgentLimit || 1);
    const accountIds = accounts.map((a) => a.id);

    const [allStats, allRules, allLogs] =
      accountIds.length > 0
        ? await Promise.all([
            prisma.threadsAutomationLog.groupBy({
              by: ["accountId", "status", "replyMode"],
              where: { accountId: { in: accountIds } },
              _count: { id: true },
            }),
            prisma.threadsAutomationRule.findMany({
              where: { accountId: { in: accountIds } },
              orderBy: { createdAt: "desc" },
              include: {
                _count: { select: { logs: true } },
              },
            }),
            prisma.threadsAutomationLog.findMany({
              where: { accountId: { in: accountIds } },
              orderBy: { createdAt: "desc" },
              take: Math.min(300, accountIds.length * 100),
              include: {
                rule: { select: { name: true, mode: true } },
              },
            }),
          ])
        : [[], [], []];

    const now = new Date();
    const statsByAccount: Record<string, any> = {};
    const rulesByAccount: Record<string, any[]> = {};
    const logsByAccount: Record<string, any[]> = {};

    for (const r of allRules) {
      if (!rulesByAccount[r.accountId]) rulesByAccount[r.accountId] = [];
      rulesByAccount[r.accountId].push(r);
    }
    for (const l of allLogs) {
      if (!logsByAccount[l.accountId]) logsByAccount[l.accountId] = [];
      if (logsByAccount[l.accountId].length < 100) {
        logsByAccount[l.accountId].push(l);
      }
    }

    const agents = accounts.map((acc) => {
      const rows = allStats.filter((s) => s.accountId === acc.id);
      const sentRows = rows.filter((r) => r.status === "SENT");
      const totalReplies = sentRows.reduce((sum, r) => sum + r._count.id, 0);
      const keywordReplies = sentRows
        .filter((r) => r.replyMode === "KEYWORD")
        .reduce((sum, r) => sum + r._count.id, 0);
      const aiReplies = sentRows
        .filter((r) => r.replyMode === "AI")
        .reduce((sum, r) => sum + r._count.id, 0);
      const failedReplies = rows
        .filter((r) => r.status === "FAILED")
        .reduce((sum, r) => sum + r._count.id, 0);
      const totalAttempts = totalReplies + failedReplies;
      const successRate =
        totalAttempts > 0
          ? `${Math.min(100, Math.round((totalReplies / totalAttempts) * 100))}%`
          : "100%";

      const stats = {
        totalReplies,
        keywordReplies,
        aiReplies,
        failedReplies,
        successRate,
      };
      statsByAccount[acc.id] = stats;

      const isLinked = Boolean(
        acc.accessToken &&
          !acc.threadsUserId.startsWith("pending_") &&
          !acc.threadsUserId.startsWith("unlinked_")
      );

      const expiry = acc.expiredAt
        ? new Date(acc.expiredAt)
        : userRecord?.proThreadsExpiredAt
        ? new Date(userRecord.proThreadsExpiredAt)
        : null;
      const isExpired = !userIsAdmin && (!expiry || expiry <= now);

      return {
        id: acc.id,
        threadsUserId: acc.threadsUserId,
        boundThreadsUserId: acc.boundThreadsUserId || null,
        boundUsername: acc.boundUsername || null,
        username: acc.username,
        name: acc.name || (acc.username ? `@${acc.username}` : "Agen Threads"),
        profilePicUrl: acc.profilePicUrl,
        biography: acc.biography,
        isActive: acc.isActive,
        isLinked,
        expiredAt: expiry ? expiry.toISOString() : null,
        isExpired,
        isTrial: Boolean(acc.isTrial),
        tokenExpiresAt: acc.tokenExpiresAt,
        createdAt: acc.createdAt,
        updatedAt: acc.updatedAt,
        rulesCount: acc._count.rules,
        logsCount: acc._count.logs,
        stats,
      };
    });

    const activeAccount =
      (targetAgentId ? accounts.find((a) => a.id === targetAgentId) : null) ||
      accounts[0] ||
      null;

    if (!activeAccount) {
      return {
        agents,
        agentLimit,
        account: null,
        rules: [],
        logs: [],
        rulesByAccount,
        logsByAccount,
        stats: {
          totalReplies: 0,
          keywordReplies: 0,
          aiReplies: 0,
          failedReplies: 0,
          successRate: "100%",
        },
        statsByAccount,
        quota: { ...DEFAULT_THREADS_QUOTA },
      };
    }

    const activeAgentSummary = agents.find((a) => a.id === activeAccount.id);

    return {
      agents,
      agentLimit,
      account: activeAgentSummary || null,
      rules: rulesByAccount[activeAccount.id] || [],
      logs: logsByAccount[activeAccount.id] || [],
      rulesByAccount,
      logsByAccount,
      stats: statsByAccount[activeAccount.id] || {
        totalReplies: 0,
        keywordReplies: 0,
        aiReplies: 0,
        failedReplies: 0,
        successRate: "100%",
      },
      statsByAccount,
      quota: { ...DEFAULT_THREADS_QUOTA },
    };
  },
  ["threads-automation-data-v2"],
  { revalidate: 60, tags: ["threads-automation"] }
);

export async function getThreadsAutomationDataAction(targetAgentId?: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return {
        error: "Unauthorized",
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
        quota: { ...DEFAULT_THREADS_QUOTA },
      };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const data = await getCachedFreshThreadsData(
      session.user.id,
      isAdmin,
      targetAgentId
    );
    return JSON.parse(JSON.stringify(data));
  } catch (err) {
    console.error("getThreadsAutomationDataAction error:", err);
    return {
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
      quota: { ...DEFAULT_THREADS_QUOTA },
    };
  }
}

export async function getThreadsQuotaAction(accountId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id || !accountId) {
      return { success: false as const, quota: { ...DEFAULT_THREADS_QUOTA } };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const account = await prisma.threadsAccount.findFirst({
      where: isAdmin ? { id: accountId } : { id: accountId, userId: session.user.id },
      select: { threadsUserId: true, accessToken: true },
    });

    if (
      !account?.accessToken ||
      account.threadsUserId.startsWith("pending_") ||
      account.threadsUserId.startsWith("unlinked_")
    ) {
      return { success: true as const, quota: { ...DEFAULT_THREADS_QUOTA } };
    }

    const quota = await getThreadsPublishingQuota(
      account.threadsUserId,
      account.accessToken
    );
    return { success: true as const, quota };
  } catch {
    return { success: false as const, quota: { ...DEFAULT_THREADS_QUOTA } };
  }
}

export async function createThreadsAgentAction({ name }: { name: string }) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const userId = session.user.id;
    const isAdmin = isAdminEmail(session.user.email);

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, threadsAgentLimit: true, proThreadsExpiredAt: true },
    });

    const isUserAdmin = isAdmin || isAdminUser(user);
    const isThreadsActive = Boolean(
      user?.proThreadsExpiredAt && new Date(user.proThreadsExpiredAt) > new Date()
    );

    if (!isUserAdmin && !isThreadsActive) {
      return {
        success: false as const,
        error: "payment_required" as const,
        message:
          "Masa aktif Threads Automation belum aktif atau sudah berakhir. Silakan berlangganan terlebih dahulu untuk membuat agen Threads.",
      };
    }

    const allowedLimit = user?.threadsAgentLimit || 1;
    const existingCount = await prisma.threadsAccount.count({ where: { userId } });

    if (!isUserAdmin && existingCount >= allowedLimit) {
      return {
        success: false as const,
        error: "payment_required" as const,
        message: `Kuota akun Threads Anda sudah penuh (${existingCount}/${allowedLimit} slot). Silakan beli paket tambahan untuk menambah agen Threads baru.`,
      };
    }

    const pendingId = `pending_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const created = await prisma.threadsAccount.create({
      data: {
        userId,
        threadsUserId: pendingId,
        username: "",
        name: name?.trim() || "Agen Threads Baru",
        accessToken: "",
        isActive: true,
        expiredAt: user?.proThreadsExpiredAt ? new Date(user.proThreadsExpiredAt) : null,
      },
    });

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const, agent: JSON.parse(JSON.stringify(created)) };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal membuat agen Threads.",
    };
  }
}

export async function updateThreadsAgentAction({
  agentId,
  name,
  isActive,
}: {
  agentId: string;
  name?: string;
  isActive?: boolean;
}) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    if (isActive === true) {
      await assertProThreads(session.user.id, session.user.email, agentId);
    }

    const data: Record<string, any> = {};
    if (typeof name === "string") data.name = name.trim();
    if (typeof isActive === "boolean") data.isActive = isActive;

    const isAdmin = isAdminEmail(session.user.email);
    await prisma.threadsAccount.updateMany({
      where: isAdmin ? { id: agentId } : { id: agentId, userId: session.user.id },
      data,
    });

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal memperbarui agen Threads.",
    };
  }
}

export async function deleteThreadsAgentAction(agentId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const existing = await prisma.threadsAccount.findFirst({
      where: isAdmin ? { id: agentId } : { id: agentId, userId: session.user.id },
    });

    if (!existing) {
      return { success: false as const, error: "Agen Threads tidak ditemukan." };
    }

    if (!isAdmin && existing.boundThreadsUserId) {
      return {
        success: false as const,
        error:
          "Agen yang sudah terikat dengan akun Threads tidak dapat dihapus agar slot tetap aman. Hubungi admin jika butuh bantuan.",
      };
    }

    await prisma.threadsAccount.delete({ where: { id: existing.id } });

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal menghapus agen Threads.",
    };
  }
}

export async function connectThreadsAccountAction(tokenInput?: string, agentId?: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    await assertProThreads(session.user.id, session.user.email, agentId);

    const userId = session.user.id;
    const isAdmin = isAdminEmail(session.user.email);
    const existing = agentId
      ? await prisma.threadsAccount.findFirst({ where: { id: agentId, userId } })
      : null;

    const token = tokenInput?.trim() || existing?.accessToken;
    if (!token) {
      return { success: false as const, error: "Access Token Threads belum diisi." };
    }

    const profile = await getThreadsProfile(token);

    if (
      !isAdmin &&
      existing?.boundThreadsUserId &&
      existing.boundThreadsUserId !== profile.id
    ) {
      return {
        success: false as const,
        error: `Slot agen ini terkunci permanen untuk akun @${
          existing.boundUsername || existing.boundThreadsUserId
        }.`,
      };
    }

    const conflicts = await prisma.threadsAccount.findMany({
      where: {
        threadsUserId: profile.id,
        ...(existing ? { id: { not: existing.id } } : {}),
      },
    });
    for (const conflict of conflicts) {
      await prisma.threadsAccount.update({
        where: { id: conflict.id },
        data: {
          threadsUserId: `unlinked_${conflict.id}_${Date.now()}`,
          accessToken: "",
          isActive: false,
        },
      });
    }

    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { proThreadsExpiredAt: true },
    });

    let account: any;
    if (existing) {
      account = await prisma.threadsAccount.update({
        where: { id: existing.id },
        data: {
          threadsUserId: profile.id,
          boundThreadsUserId: existing.boundThreadsUserId || profile.id,
          boundUsername: existing.boundUsername || profile.username,
          username: profile.username,
          name:
            existing.name && !existing.name.startsWith("Agen ")
              ? existing.name
              : profile.name || `@${profile.username}`,
          profilePicUrl: profile.profilePicUrl,
          biography: profile.biography,
          accessToken: token,
          isActive: true,
          expiredAt:
            existing.expiredAt ||
            (user?.proThreadsExpiredAt ? new Date(user.proThreadsExpiredAt) : null),
        },
      });
    } else {
      account = await prisma.threadsAccount.create({
        data: {
          userId,
          threadsUserId: profile.id,
          boundThreadsUserId: profile.id,
          boundUsername: profile.username,
          username: profile.username,
          name: profile.name || `@${profile.username}`,
          profilePicUrl: profile.profilePicUrl,
          biography: profile.biography,
          accessToken: token,
          isActive: true,
          expiredAt: user?.proThreadsExpiredAt ? new Date(user.proThreadsExpiredAt) : null,
        },
      });
    }

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    const { accessToken: _omit, ...safe } = account;
    return { success: true as const, account: JSON.parse(JSON.stringify(safe)) };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal menghubungkan akun Threads.",
    };
  }
}

export async function disconnectThreadsAccountAction(accountId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const account = await prisma.threadsAccount.findFirst({
      where: isAdmin ? { id: accountId } : { id: accountId, userId: session.user.id },
    });
    if (!account) {
      return { success: false as const, error: "Akun Threads tidak ditemukan." };
    }

    const boundId =
      account.boundThreadsUserId ||
      (account.threadsUserId &&
      !account.threadsUserId.startsWith("pending_") &&
      !account.threadsUserId.startsWith("unlinked_")
        ? account.threadsUserId
        : null);
    const boundUser = account.boundUsername || account.username || null;

    await prisma.threadsAccount.update({
      where: { id: account.id },
      data: {
        threadsUserId: `unlinked_${account.id}_${Date.now()}`,
        boundThreadsUserId: boundId,
        boundUsername: boundUser,
        username: boundUser || "",
        accessToken: "",
        isActive: false,
      },
    });

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal memutus koneksi Threads.",
    };
  }
}

export async function getThreadsPostsAction(limit = 15, accountId?: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized", posts: [] };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const account = accountId
      ? await prisma.threadsAccount.findFirst({
          where: isAdmin ? { id: accountId } : { id: accountId, userId: session.user.id },
        })
      : await prisma.threadsAccount.findFirst({
          where: { userId: session.user.id, isActive: true },
        });

    if (!account?.accessToken) {
      return { success: false as const, error: "Akun Threads belum terhubung.", posts: [] };
    }

    const posts = await getThreadsUserPosts(account.accessToken, limit);
    return { success: true as const, posts };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal memuat postingan Threads.",
      posts: [],
    };
  }
}

export async function saveThreadsRuleAction(payload: {
  id?: string;
  accountId: string;
  name: string;
  triggerType: string;
  specificPostId?: string | null;
  specificPostText?: string | null;
  mode: string;
  keywords: string[] | string;
  keywordMatchStyle?: string;
  replyTemplates: string[];
  replyCtaUrl?: string | null;
  aiEnabled?: boolean;
  aiPersona?: string | null;
  aiProductContext?: string | null;
  aiCtaLink?: string | null;
  aiTone?: string;
  aiModel?: string;
  replyToLevel?: string;
  maxRepliesPerUser?: number;
  isActive?: boolean;
}) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    await assertProThreads(session.user.id, session.user.email, payload.accountId);

    const isAdmin = isAdminEmail(session.user.email);
    const account = await prisma.threadsAccount.findFirst({
      where: isAdmin
        ? { id: payload.accountId }
        : { id: payload.accountId, userId: session.user.id },
    });
    if (!account) {
      return { success: false as const, error: "Akun Threads tidak valid." };
    }

    const cleanKeywords = (
      Array.isArray(payload.keywords)
        ? payload.keywords
        : typeof payload.keywords === "string"
        ? payload.keywords.split(",")
        : []
    )
      .map((k) => k.trim())
      .filter(Boolean);

    const cleanTemplates = (Array.isArray(payload.replyTemplates) ? payload.replyTemplates : [])
      .map((t) => t.trim())
      .filter(Boolean);

    const mode = ["KEYWORD_ONLY", "AI_ONLY", "HYBRID"].includes(payload.mode)
      ? payload.mode
      : "HYBRID";

    const data = {
      name: payload.name.trim() || "Aturan Threads",
      triggerType: payload.triggerType === "SPECIFIC_POST" ? "SPECIFIC_POST" : "ALL_POSTS",
      specificPostId:
        payload.triggerType === "SPECIFIC_POST" ? payload.specificPostId?.trim() || null : null,
      specificPostText:
        payload.triggerType === "SPECIFIC_POST" ? payload.specificPostText?.trim() || null : null,
      mode,
      keywords: cleanKeywords,
      keywordMatchStyle: payload.keywordMatchStyle || "Contains",
      replyTemplates: cleanTemplates,
      replyCtaUrl: payload.replyCtaUrl?.trim() || null,
      aiEnabled: mode === "KEYWORD_ONLY" ? false : payload.aiEnabled ?? true,
      aiPersona: payload.aiPersona?.trim() || null,
      aiProductContext: payload.aiProductContext?.trim() || null,
      aiCtaLink: payload.aiCtaLink?.trim() || null,
      aiTone: payload.aiTone || "Ramah & Natural",
      aiModel: payload.aiModel || "openai/gpt-oss-120b",
      replyToLevel: payload.replyToLevel === "ALL_LEVELS" ? "ALL_LEVELS" : "TOP_LEVEL",
      maxRepliesPerUser: Math.max(1, Math.min(10, Number(payload.maxRepliesPerUser) || 2)),
      isActive: payload.isActive ?? true,
    };

    let saved: any;
    if (payload.id) {
      const existing = await prisma.threadsAutomationRule.findUnique({
        where: { id: payload.id },
        include: { account: true },
      });
      if (!existing || (!isAdmin && existing.account.userId !== session.user.id)) {
        return { success: false as const, error: "Aturan Threads tidak ditemukan." };
      }
      saved = await prisma.threadsAutomationRule.update({
        where: { id: payload.id },
        data,
      });
    } else {
      saved = await prisma.threadsAutomationRule.create({
        data: {
          accountId: account.id,
          ...data,
        },
      });
    }

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const, rule: JSON.parse(JSON.stringify(saved)) };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal menyimpan aturan Threads.",
    };
  }
}

export async function toggleThreadsRuleAction(ruleId: string, isActive: boolean) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const rule = await prisma.threadsAutomationRule.findUnique({
      where: { id: ruleId },
      include: { account: true },
    });
    if (!rule || (!isAdmin && rule.account.userId !== session.user.id)) {
      return { success: false as const, error: "Aturan tidak ditemukan." };
    }

    if (isActive) {
      await assertProThreads(session.user.id, session.user.email, rule.accountId);
    }

    await prisma.threadsAutomationRule.update({
      where: { id: ruleId },
      data: { isActive },
    });

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal memperbarui status aturan.",
    };
  }
}

export async function deleteThreadsRuleAction(ruleId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const rule = await prisma.threadsAutomationRule.findUnique({
      where: { id: ruleId },
      include: { account: true },
    });
    if (!rule || (!isAdmin && rule.account.userId !== session.user.id)) {
      return { success: false as const, error: "Aturan tidak ditemukan." };
    }

    await prisma.threadsAutomationRule.delete({ where: { id: ruleId } });
    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal menghapus aturan.",
    };
  }
}

export async function duplicateThreadsRuleAction(ruleId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const rule = await prisma.threadsAutomationRule.findUnique({
      where: { id: ruleId },
      include: { account: true },
    });
    if (!rule || (!isAdmin && rule.account.userId !== session.user.id)) {
      return { success: false as const, error: "Aturan tidak ditemukan." };
    }

    await assertProThreads(session.user.id, session.user.email, rule.accountId);

    const created = await prisma.threadsAutomationRule.create({
      data: {
        accountId: rule.accountId,
        name: `${rule.name} (Salinan)`,
        triggerType: rule.triggerType,
        specificPostId: rule.specificPostId,
        specificPostText: rule.specificPostText,
        mode: rule.mode,
        keywords: rule.keywords,
        keywordMatchStyle: rule.keywordMatchStyle,
        replyTemplates: rule.replyTemplates,
        replyCtaUrl: rule.replyCtaUrl,
        aiEnabled: rule.aiEnabled,
        aiPersona: rule.aiPersona,
        aiProductContext: rule.aiProductContext,
        aiCtaLink: rule.aiCtaLink,
        aiTone: rule.aiTone,
        aiModel: rule.aiModel,
        replyToLevel: rule.replyToLevel,
        maxRepliesPerUser: rule.maxRepliesPerUser,
        isActive: false,
      },
    });

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const, rule: JSON.parse(JSON.stringify(created)) };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal menduplikasi aturan Threads.",
    };
  }
}

export async function hideThreadsReplyAction(logId: string, hide: boolean) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const log = await prisma.threadsAutomationLog.findUnique({
      where: { id: logId },
      include: { account: true },
    });
    if (
      !log ||
      (!isAdmin && log.account.userId !== session.user.id) ||
      !log.account.accessToken
    ) {
      return { success: false as const, error: "Log atau akses akun tidak ditemukan." };
    }

    await manageThreadsReplyVisibility({
      replyId: log.incomingReplyId,
      hide,
      accessToken: log.account.accessToken,
    });

    await prisma.threadsAutomationLog.update({
      where: { id: log.id },
      data: { isHidden: hide },
    });

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal memoderasi komentar Threads.",
    };
  }
}

async function executeRetryForThreadsLog(
  log: any,
  userGroqApiKey: string | null
): Promise<{ ok: boolean; error?: string }> {
  let outgoingText = log.outgoingText || "";
  let replyMode = log.replyMode;

  if (!outgoingText && log.rule) {
    const evaluation = await evaluateThreadsRuleResponse({
      incomingText: log.incomingText,
      fromUsername: log.fromUsername,
      rootPostText: log.rule.specificPostText,
      rule: log.rule,
      userGroqApiKey,
    });
    if (evaluation.shouldReply) {
      outgoingText = evaluation.replyText;
      replyMode = evaluation.replyMode;
    }
  }

  if (!outgoingText) {
    return { ok: false, error: "Tidak ada teks balasan yang dapat dikirim ulang." };
  }

  const published = await publishThreadsReply({
    threadsUserId: log.account.threadsUserId,
    accessToken: log.account.accessToken,
    replyToId: log.incomingReplyId,
    text: outgoingText,
  });

  await prisma.threadsAutomationLog.update({
    where: { id: log.id },
    data: {
      replyMode,
      outgoingText,
      containerId: published.containerId,
      publishedReplyId: published.publishedReplyId,
      status: "SENT",
      errorMessage: null,
    },
  });

  return { ok: true };
}

export async function retryFailedThreadsLogAction(logId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const log = await prisma.threadsAutomationLog.findUnique({
      where: { id: logId },
      include: { account: true, rule: true },
    });

    if (
      !log ||
      (!isAdmin && log.account.userId !== session.user.id) ||
      !log.account.accessToken
    ) {
      return { success: false as const, error: "Log atau token Threads tidak ditemukan." };
    }

    await assertProThreads(session.user.id, session.user.email, log.accountId);

    const user = await prisma.user.findUnique({
      where: { id: log.account.userId },
      select: { groqApiKey: true },
    });

    const outcome = await executeRetryForThreadsLog(log, user?.groqApiKey || null);
    if (!outcome.ok) {
      return {
        success: false as const,
        error: outcome.error || "Gagal mengirim ulang balasan Threads.",
      };
    }

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return { success: true as const };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal mengirim ulang balasan Threads.",
    };
  }
}

export async function retryFailedThreadsRuleLogsAction(ruleId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const isAdmin = isAdminEmail(session.user.email);
    const rule = await prisma.threadsAutomationRule.findUnique({
      where: { id: ruleId },
      include: { account: true },
    });

    if (!rule || (!isAdmin && rule.account.userId !== session.user.id)) {
      return { success: false as const, error: "Aturan Threads tidak ditemukan." };
    }
    if (!rule.account.accessToken) {
      return { success: false as const, error: "Akun Threads belum terhubung." };
    }

    await assertProThreads(session.user.id, session.user.email, rule.accountId);

    const failedLogs = await prisma.threadsAutomationLog.findMany({
      where: {
        ruleId: rule.id,
        status: "FAILED",
      },
      orderBy: { createdAt: "desc" },
      take: 20,
      include: { account: true, rule: true },
    });

    if (failedLogs.length === 0) {
      return {
        success: true as const,
        retriedCount: 0,
        message: "Tidak ada log gagal untuk aturan ini.",
      };
    }

    const user = await prisma.user.findUnique({
      where: { id: rule.account.userId },
      select: { groqApiKey: true },
    });

    let sentCount = 0;
    let failedCount = 0;

    for (const log of failedLogs) {
      try {
        const res = await executeRetryForThreadsLog(log, user?.groqApiKey || null);
        if (res.ok) sentCount += 1;
        else failedCount += 1;
      } catch {
        failedCount += 1;
      }
    }

    invalidateThreadsCache();
    revalidatePath("/ruang-automation");
    return {
      success: sentCount > 0,
      retriedCount: sentCount,
      message:
        sentCount > 0
          ? `${sentCount} balasan gagal berhasil dikirim ulang${
              failedCount > 0 ? `, ${failedCount} masih gagal` : ""
            }.`
          : "Gagal mengirim ulang balasan. Pastikan koneksi akun Threads masih aktif.",
      error: sentCount === 0 ? "Gagal mengirim ulang semua log." : undefined,
    };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal memproses kirim ulang log Threads.",
    };
  }
}

export async function simulateThreadsReplyAction(params: {
  incomingText: string;
  fromUsername?: string;
  rootPostText?: string;
  mode: string;
  keywords: string[];
  keywordMatchStyle: string;
  replyTemplates: string[];
  replyCtaUrl?: string;
  aiEnabled: boolean;
  aiPersona?: string;
  aiProductContext?: string;
  aiCtaLink?: string;
  aiTone?: string;
  aiModel?: string;
}) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false as const, error: "Unauthorized" };
    }

    const user = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { groqApiKey: true },
    });

    const result = await evaluateThreadsRuleResponse({
      incomingText: params.incomingText,
      fromUsername: params.fromUsername || "pembaca_threads",
      rootPostText: params.rootPostText || null,
      rule: {
        id: "simulator",
        name: "Simulator",
        mode: params.mode,
        keywords: params.keywords,
        keywordMatchStyle: params.keywordMatchStyle,
        replyTemplates: params.replyTemplates,
        replyCtaUrl: params.replyCtaUrl,
        aiEnabled: params.aiEnabled,
        aiPersona: params.aiPersona,
        aiProductContext: params.aiProductContext,
        aiCtaLink: params.aiCtaLink,
        aiTone: params.aiTone,
        aiModel: params.aiModel,
      },
      userGroqApiKey: user?.groqApiKey || null,
    });

    return { success: true as const, ...result };
  } catch (err: any) {
    return {
      success: false as const,
      error: err.message || "Gagal menjalankan simulasi Threads AI.",
    };
  }
}
