import { NextRequest, NextResponse, after } from "next/server";
import crypto from "crypto";
import prisma from "@/lib/prisma";
import { isAdminEmail } from "@/lib/admin";
import { getThreadsPostText, publishThreadsReply } from "@/lib/threadsApi";
import { evaluateThreadsRuleResponse } from "@/lib/ai/threadsAiReply";

export const maxDuration = 60;

interface NormalizedReplyEvent {
  ownerHintId?: string;
  replyId: string;
  text: string;
  fromUserId?: string;
  fromUsername: string;
  rootPostId?: string;
  rootPostOwnerId?: string;
  rootPostUsername?: string;
  repliedToId?: string;
  isNestedReply: boolean;
}

export async function GET(req: NextRequest) {
  const mode = req.nextUrl.searchParams.get("hub.mode");
  const token = req.nextUrl.searchParams.get("hub.verify_token");
  const challenge = req.nextUrl.searchParams.get("hub.challenge");

  const expectedToken =
    process.env.THREADS_WEBHOOK_VERIFY_TOKEN ||
    process.env.META_WEBHOOK_VERIFY_TOKEN ||
    "ruang_creative_muslim_threads_2026";

  if (mode === "subscribe" && token === expectedToken) {
    console.log("✅ [Threads Webhook] Verifikasi berhasil.");
    return new Response(challenge || "", {
      status: 200,
      headers: { "Content-Type": "text/plain" },
    });
  }

  console.warn("⚠️ [Threads Webhook] Token verifikasi tidak cocok.");
  return new Response("Forbidden", { status: 403 });
}

function extractReplyEvents(body: any): NormalizedReplyEvent[] {
  const events: NormalizedReplyEvent[] = [];

  const pushRawValue = (val: any, ownerHintId?: string) => {
    if (!val || typeof val !== "object") return;
    const replyId = String(val.id || val.reply_id || "");
    const text = String(val.text || "").trim();
    if (!replyId || !text) return;

    const fromUsername = String(
      val.username || val.from?.username || val.owner?.username || "threads_user"
    ).replace(/^@+/, "");
    const fromUserId = val.from?.id
      ? String(val.from.id)
      : val.owner?.id
      ? String(val.owner.id)
      : undefined;
    const rootPostId = val.root_post?.id ? String(val.root_post.id) : undefined;
    const rootPostOwnerId = val.root_post?.owner?.id
      ? String(val.root_post.owner.id)
      : undefined;
    const rootPostUsername = val.root_post?.owner?.username
      ? String(val.root_post.owner.username).replace(/^@+/, "")
      : val.root_post?.username
      ? String(val.root_post.username).replace(/^@+/, "")
      : undefined;
    const repliedToId = val.replied_to?.id ? String(val.replied_to.id) : undefined;

    const isNestedReply = Boolean(
      repliedToId && rootPostId && repliedToId !== rootPostId
    );

    events.push({
      ownerHintId: ownerHintId || rootPostOwnerId,
      replyId,
      text,
      fromUserId,
      fromUsername,
      rootPostId,
      rootPostOwnerId,
      rootPostUsername,
      repliedToId,
      isNestedReply,
    });
  };

  if (Array.isArray(body?.values)) {
    for (const item of body.values) {
      if (item?.field === "replies" && item?.value) {
        pushRawValue(item.value, item.owner_id ? String(item.owner_id) : undefined);
      } else if (item?.id && item?.text) {
        pushRawValue(item, item.owner_id ? String(item.owner_id) : undefined);
      }
    }
  }

  if (Array.isArray(body?.entry)) {
    for (const entry of body.entry) {
      const entryId = entry?.id ? String(entry.id) : undefined;
      const changes = Array.isArray(entry?.changes) ? entry.changes : [];
      for (const ch of changes) {
        if ((ch.field === "replies" || ch.field === "mentions") && ch.value) {
          pushRawValue(ch.value, entryId);
        }
      }
    }
  }

  if ((body?.field === "replies" || body?.field === "mentions") && body?.value) {
    pushRawValue(body.value, body.target_id ? String(body.target_id) : undefined);
  }

  return events;
}

async function resolveTargetThreadsAccount(evt: NormalizedReplyEvent) {
  const activeAccounts = await (prisma as any).threadsAccount.findMany({
    where: {
      isActive: true,
      accessToken: { not: "" },
    },
    include: {
      user: {
        select: {
          id: true,
          email: true,
          role: true,
          groqApiKey: true,
          proThreadsExpiredAt: true,
        },
      },
    },
  });

  if (activeAccounts.length === 0) return null;

  if (evt.ownerHintId) {
    const byId = activeAccounts.find((a: any) => a.threadsUserId === evt.ownerHintId);
    if (byId) return byId;
  }

  if (evt.rootPostUsername) {
    const byUser = activeAccounts.find(
      (a: any) => a.username.toLowerCase() === evt.rootPostUsername!.toLowerCase()
    );
    if (byUser) return byUser;
  }

  if (evt.rootPostId) {
    for (const acc of activeAccounts) {
      try {
        const res = await fetch(
          `https://graph.threads.net/v1.0/${encodeURIComponent(
            evt.rootPostId
          )}?fields=id,username&access_token=${encodeURIComponent(acc.accessToken)}`,
          { cache: "no-store" }
        );
        if (res.ok) {
          const data = await res.json().catch(() => null);
          if (
            data?.username &&
            String(data.username).toLowerCase() === acc.username.toLowerCase()
          ) {
            return acc;
          }
        }
      } catch {}
    }
  }

  // Fallback only if single account is active and no explicit conflicting target was sent
  if (activeAccounts.length === 1 && !evt.ownerHintId && !evt.rootPostUsername) {
    return activeAccounts[0];
  }

  return null;
}

function hasActiveThreadsLicense(account: any): boolean {
  const user = account?.user;
  if (!user) return false;
  if (isAdminEmail(user.email) || user.role === "ADMIN") return true;

  const now = new Date();
  if (account.expiredAt) {
    return new Date(account.expiredAt) > now;
  }
  return Boolean(user.proThreadsExpiredAt && new Date(user.proThreadsExpiredAt) > now);
}

async function processThreadsReplyEvent(evt: NormalizedReplyEvent) {
  try {
    // 1. Idempotency check
    const existing = await (prisma as any).threadsAutomationLog.findUnique({
      where: { incomingReplyId: evt.replyId },
    });
    if (existing) {
      return;
    }

    // 2. Resolve Threads Account
    const account = await resolveTargetThreadsAccount(evt);
    if (!account || !account.accessToken) {
      return;
    }

    // 3. Enforce PRO / Agent Expiry before executing automation
    if (!hasActiveThreadsLicense(account)) {
      console.warn(
        `⛔ [Threads Webhook] Automation blocked for @${account.username || account.id}: User Threads license expired.`
      );
      return;
    }

    // 4. Anti-self-loop: ignore our own comments
    if (
      (evt.fromUserId && evt.fromUserId === account.threadsUserId) ||
      evt.fromUsername.toLowerCase() === account.username.toLowerCase()
    ) {
      return;
    }

    // 5. Fetch active rules for this account
    const allRules = await (prisma as any).threadsAutomationRule.findMany({
      where: { accountId: account.id, isActive: true },
      orderBy: { createdAt: "desc" },
    });

    if (allRules.length === 0) return;

    const specificRules = evt.rootPostId
      ? allRules.filter(
          (r: any) =>
            r.triggerType === "SPECIFIC_POST" && r.specificPostId === evt.rootPostId
        )
      : [];

    const candidateRules =
      specificRules.length > 0
        ? specificRules
        : allRules.filter((r: any) => r.triggerType === "ALL_POSTS");

    if (candidateRules.length === 0) return;

    let selectedRule: any = null;
    for (const rule of candidateRules) {
      if (rule.replyToLevel === "TOP_LEVEL" && evt.isNestedReply) {
        continue;
      }

      if (rule.maxRepliesPerUser > 0) {
        const recentCount = await (prisma as any).threadsAutomationLog.count({
          where: {
            accountId: account.id,
            status: "SENT",
            ...(evt.rootPostId ? { rootPostId: evt.rootPostId } : {}),
            ...(evt.fromUserId
              ? { fromUserId: evt.fromUserId }
              : { fromUsername: evt.fromUsername }),
          },
        });
        if (recentCount >= rule.maxRepliesPerUser) {
          continue;
        }
      }

      selectedRule = rule;
      break;
    }

    if (!selectedRule) {
      return;
    }

    let rootPostText = selectedRule.specificPostText || null;
    if (!rootPostText && evt.rootPostId) {
      rootPostText = await getThreadsPostText(evt.rootPostId, account.accessToken);
    }

    const evaluation = await evaluateThreadsRuleResponse({
      incomingText: evt.text,
      fromUsername: evt.fromUsername,
      rootPostText,
      rule: selectedRule,
      userGroqApiKey: account.user?.groqApiKey || null,
    });

    if (!evaluation.shouldReply || !evaluation.replyText) {
      await (prisma as any).threadsAutomationLog
        .create({
          data: {
            accountId: account.id,
            ruleId: selectedRule.id,
            rootPostId: evt.rootPostId || null,
            incomingReplyId: evt.replyId,
            repliedToId: evt.repliedToId || null,
            fromUserId: evt.fromUserId || null,
            fromUsername: evt.fromUsername,
            incomingText: evt.text.slice(0, 1000),
            replyMode: "SKIPPED",
            status: "SKIPPED",
            errorMessage: evaluation.reason,
          },
        })
        .catch(() => {});
      return;
    }

    const logRecord = await (prisma as any).threadsAutomationLog.create({
      data: {
        accountId: account.id,
        ruleId: selectedRule.id,
        rootPostId: evt.rootPostId || null,
        incomingReplyId: evt.replyId,
        repliedToId: evt.repliedToId || null,
        fromUserId: evt.fromUserId || null,
        fromUsername: evt.fromUsername,
        incomingText: evt.text.slice(0, 1000),
        replyMode: evaluation.replyMode,
        outgoingText: evaluation.replyText.slice(0, 500),
        status: "SENT",
      },
    });

    try {
      const published = await publishThreadsReply({
        threadsUserId: account.threadsUserId,
        accessToken: account.accessToken,
        replyToId: evt.replyId,
        text: evaluation.replyText,
      });

      await (prisma as any).threadsAutomationLog.update({
        where: { id: logRecord.id },
        data: {
          containerId: published.containerId,
          publishedReplyId: published.publishedReplyId,
          status: "SENT",
          errorMessage: evaluation.modelUsed
            ? `Model: ${evaluation.modelUsed}`
            : null,
        },
      });
    } catch (pubErr: any) {
      await (prisma as any).threadsAutomationLog.update({
        where: { id: logRecord.id },
        data: {
          status: "FAILED",
          errorMessage: pubErr?.message || "Gagal mempublikasikan balasan Threads.",
        },
      });
    }
  } catch (err: any) {
    if (err?.code === "P2002") return;
    console.error("❌ [Threads Webhook] Worker error:", err);
  }
}

export async function POST(req: NextRequest) {
  try {
    const rawBody = await req.text();
    const signature = req.headers.get("x-hub-signature-256");
    const secret = process.env.THREADS_CLIENT_SECRET || process.env.META_APP_SECRET;

    if (secret && signature) {
      const hmac = crypto.createHmac("sha256", secret);
      const expectedDigest = `sha256=${hmac.update(rawBody).digest("hex")}`;
      const sigBuf = Buffer.from(signature);
      const digestBuf = Buffer.from(expectedDigest);

      if (sigBuf.length !== digestBuf.length || !crypto.timingSafeEqual(sigBuf, digestBuf)) {
        console.warn("⚠️ [Threads Webhook] Invalid x-hub-signature-256");
        return new Response("Forbidden: Invalid signature", { status: 403 });
      }
    } else if (secret && !signature) {
      console.warn("⚠️ [Threads Webhook] Missing x-hub-signature-256 header");
      return new Response("Forbidden: Missing signature", { status: 403 });
    }

    let body: any;
    try {
      body = JSON.parse(rawBody);
    } catch {
      return new NextResponse("INVALID_JSON", { status: 400 });
    }

    const events = extractReplyEvents(body);
    if (events.length > 0) {
      after(async () => {
        for (const evt of events) {
          await processThreadsReplyEvent(evt);
        }
      });
    }

    return new NextResponse("EVENT_RECEIVED", { status: 200 });
  } catch (err) {
    console.error("❌ [Threads Webhook Error]:", err);
    return new NextResponse("EVENT_RECEIVED", { status: 200 });
  }
}
