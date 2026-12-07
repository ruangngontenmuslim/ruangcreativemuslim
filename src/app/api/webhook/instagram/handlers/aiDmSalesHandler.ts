// src/app/api/webhook/instagram/handlers/aiDmSalesHandler.ts
// Isolated conversational AI CS handler for Instagram Direct Messages (triggerType === "DM").
// Features:
// - Next.js 16 after() post-response background execution (Meta gets instant 200 OK)
// - Randomized natural anti-spam delay (5-10s / 10-20s / 20-35s)
// - Smart message batching via lastUserMessageId check after delay
// - Typing indicator ("typing_on") + short multi-bubble pacing
// - Auto Human Takeover via echo detection (botSentMessageIds + active-send guard)
// - 24h per-sender reply cap & tracked CTR link delivery on Step 4 Closing

import { after } from "next/server";
import type { InstagramAiConversation, InstagramAutomationRule } from "@prisma/client";
import prisma from "@/lib/prisma";
import { generateAiCsReply } from "@/lib/ai/instagramAiCs";
import {
  AiCsChatMessage,
  AiCsConfig,
  AiCsFunnelStage,
  AiCsTriggerSource,
  buildSendingLockMarker,
  getRandomDelayMs,
  isAiCsSupportedTriggerType,
  isBotOwnedEchoEvent,
  isPostLinkClosingAck,
  isStoryTriggerType,
  normalizeAiCsConfig,
  stripSendingLockMarkers,
} from "@/lib/ai/instagramAiCsTypes";
import {
  buildButtonTemplateMessage,
  buildTrackedUrl,
  parseLogMeta,
  postToMetaGraph,
  stringifyLogMeta,
} from "./webhookHelpers";

export interface WebhookAccountContext {
  id: string;
  userId?: string;
  instagramId?: string | null;
  pageId?: string | null;
  username?: string | null;
  accessToken: string;
  user?: {
    id?: string;
    groqApiKey?: string | null;
  } | null;
}

export interface WebhookMsgEvent {
  recipient?: { id?: string };
  sender?: { id?: string };
  message?: {
    is_echo?: boolean;
    mid?: string;
    id?: string;
    text?: string;
    app_id?: string | number | null;
  };
}

interface ParsedRuleConfig {
  dmReplyMode?: string;
  aiCsConfig?: Partial<AiCsConfig>;
  [key: string]: unknown;
}

const DAY_MS = 24 * 60 * 60 * 1000;

// In-memory short-lived guards to prevent Meta echo race conditions when bot sends DMs
const recentBotMessageIds = new Map<string, number>();
const botActiveSendingUntil = new Map<string, number>();

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

function recordRecentBotMid(mid: string | undefined | null) {
  if (!mid) return;
  const now = Date.now();
  recentBotMessageIds.set(mid, now);
  if (recentBotMessageIds.size > 600) {
    for (const [k, ts] of recentBotMessageIds.entries()) {
      if (now - ts > 10 * 60 * 1000) recentBotMessageIds.delete(k);
    }
  }
}

function isRecentlySentByBot(mid?: string | null): boolean {
  if (!mid) return false;
  const ts = recentBotMessageIds.get(mid);
  return Boolean(ts && Date.now() - ts < 10 * 60 * 1000);
}

function parseRuleConfigSafe(dmMessage?: string | null): ParsedRuleConfig {
  if (!dmMessage) return {};
  try {
    if (
      dmMessage.startsWith("{") ||
      dmMessage.includes('"dmReplyMode"') ||
      dmMessage.includes('"mainMessage"')
    ) {
      const parsed: unknown = JSON.parse(dmMessage);
      if (parsed && typeof parsed === "object") {
        return parsed as ParsedRuleConfig;
      }
    }
  } catch {}
  return {};
}

function parseHistorySafe(messagesJson?: string | null): AiCsChatMessage[] {
  if (!messagesJson) return [];
  try {
    const parsed: unknown = JSON.parse(messagesJson);
    if (Array.isArray(parsed)) {
      return parsed.filter(
        (m): m is AiCsChatMessage =>
          Boolean(m) &&
          typeof m === "object" &&
          ((m as AiCsChatMessage).role === "user" ||
            (m as AiCsChatMessage).role === "assistant") &&
          typeof (m as AiCsChatMessage).text === "string"
      );
    }
  } catch {}
  return [];
}

/**
 * Called on every `msgEvent.message?.is_echo === true` webhook event.
 * Distinguishes bot-sent replies from manual owner replies from the Instagram app.
 * When the owner manually replies, pauses AI CS for `humanTakeoverHours` (6/12/24h).
 */
export async function handleOwnerEchoTakeover(
  account: WebhookAccountContext,
  msgEvent: WebhookMsgEvent
): Promise<void> {
  try {
    if (!msgEvent?.message?.is_echo) return;

    const recipientId = String(msgEvent.recipient?.id || "");
    const mid = String(msgEvent.message?.mid || msgEvent.message?.id || "");
    if (!recipientId || recipientId === account.instagramId || recipientId === account.pageId) {
      return;
    }

    const sendKey = `${account.id}:${recipientId}`;
    if (isRecentlySentByBot(mid)) {
      return;
    }
    const activeUntil = botActiveSendingUntil.get(sendKey) || 0;
    if (activeUntil > Date.now()) {
      return;
    }

    const existingConv = await prisma.instagramAiConversation.findUnique({
      where: {
        accountId_senderId: {
          accountId: account.id,
          senderId: recipientId,
        },
      },
      include: { rule: true },
    });

    if (!existingConv) return;

    const storedBotIds: string[] = Array.isArray(existingConv.botSentMessageIds)
      ? existingConv.botSentMessageIds
      : [];
    const existingHistory = parseHistorySafe(existingConv.messagesJson);
    const ownerText = (msgEvent.message?.text || "").trim();

    // 4-Layer Cross-Instance Echo Shield (Vercel Serverless Safe):
    // 1. Meta `app_id` check (API/bot replies carry app_id; manual IG replies do not)
    // 2. DB `__SENDING__:<ts>` lock marker written before Meta Graph send
    // 3. Persisted `botSentMessageIds` match
    // 4. Recent assistant reply text match (within 90s)
    const echoCheck = isBotOwnedEchoEvent({
      mid,
      appId: msgEvent.message?.app_id,
      echoText: ownerText,
      storedBotIds,
      recentHistory: existingHistory,
    });
    if (echoCheck.isBot) {
      return;
    }

    // Confirmed: owner replied manually from Instagram app! Activate Human Takeover pause.
    const ruleConfig = parseRuleConfigSafe(existingConv.rule?.dmMessage);
    const aiConfig = normalizeAiCsConfig(ruleConfig.aiCsConfig);
    const takeoverUntil = new Date(
      Date.now() + aiConfig.humanTakeoverHours * 60 * 60 * 1000
    );

    const updatedHistory = [...existingHistory];
    if (ownerText) {
      updatedHistory.push({
        role: "assistant",
        text: ownerText.slice(0, 600),
        timestamp: new Date().toISOString(),
      });
    }

    await prisma.instagramAiConversation.update({
      where: { id: existingConv.id },
      data: {
        humanTakeoverUntil: takeoverUntil,
        messagesJson: JSON.stringify(updatedHistory.slice(-16)),
      },
    });

    console.log(
      `🤝 [AI CS DM] Human Takeover activated for @${account.username} -> sender ${recipientId} until ${takeoverUntil.toISOString()} (${aiConfig.humanTakeoverHours}h)`
    );
  } catch (err) {
    console.warn("⚠️ [AI CS DM] handleOwnerEchoTakeover error:", err);
  }
}

/**
 * Checks if `(account.id, senderId)` already has an active AI CS conversation within the 24h window.
 * Returns `true` if handled (either scheduled for AI CS reply, paused by Human Takeover, or polite-paused ack).
 * Returns `false` if no active AI CS conversation exists so normal DM rules can run.
 */
export async function tryContinueActiveAiCsConversation(params: {
  account: WebhookAccountContext;
  origin: string;
  senderId: string;
  senderUsername: string;
  senderFirstName?: string;
  msgText: string;
  messageId?: string;
  isStoryInteraction?: boolean;
  storyId?: string | null;
}): Promise<boolean> {
  const {
    account,
    origin,
    senderId,
    senderUsername,
    senderFirstName,
    msgText,
    messageId,
    isStoryInteraction = false,
    storyId = null,
  } = params;

  const existingConv = await prisma.instagramAiConversation.findUnique({
    where: {
      accountId_senderId: {
        accountId: account.id,
        senderId,
      },
    },
    include: { rule: true },
  });

  if (!existingConv || !existingConv.rule) return false;

  // Verify the linked rule is still active, supports AI CS (DM or Story), and is in AI_CS mode
  if (
    !existingConv.rule.isActive ||
    !isAiCsSupportedTriggerType(existingConv.rule.triggerType)
  ) {
    return false;
  }

  const ruleConfig = parseRuleConfigSafe(existingConv.rule.dmMessage);
  if (ruleConfig.dmReplyMode !== "AI_CS") {
    return false;
  }

  // Only auto-continue conversations active within the last 24 hours
  const lastActivityMs = new Date(
    existingConv.lastUserMessageAt || existingConv.updatedAt
  ).getTime();
  if (Date.now() - lastActivityMs > DAY_MS) {
    return false;
  }

  // Story Fallback Guard when an unruled Story interaction reaches dmHandler:
  // 1) If active conv belongs to a DM rule whose allowStoryFallback is OFF -> silently ignore!
  // 2) If active conv belongs to a DIFFERENT specific Story rule -> do NOT hijack this unruled Story;
  //    return false so dmHandler can evaluate DM rule fallback setting cleanly.
  if (isStoryInteraction) {
    if (existingConv.rule.triggerType === "DM") {
      const dmAiCfg = normalizeAiCsConfig(ruleConfig.aiCsConfig);
      if (!dmAiCfg.allowStoryFallback) {
        console.log(
          `🔇 [AI CS DM] Story fallback OFF on rule "${existingConv.rule.name}" — skipping unruled story reply from sender ${senderId}.`
        );
        return true;
      }
    } else if (isStoryTriggerType(existingConv.rule.triggerType)) {
      const sameSpecificStory =
        existingConv.rule.triggerType === "SPECIFIC_STORY" &&
        Boolean(storyId) &&
        String(existingConv.rule.specificPostId) === String(storyId);
      if (existingConv.rule.triggerType !== "ALL_STORIES" && !sameSpecificStory) {
        return false;
      }
    }
  }

  // Respect active Human Takeover pause — silently hold off so owner isn't interrupted
  if (
    existingConv.humanTakeoverUntil &&
    new Date(existingConv.humanTakeoverUntil).getTime() > Date.now()
  ) {
    console.log(
      `⏸️ [AI CS DM] Human Takeover active for sender ${senderId} until ${existingConv.humanTakeoverUntil.toISOString()}. Skipping AI reply.`
    );
    return true;
  }

  // If conversation is already in PAUSED_POLITE (e.g. post-link thank-you already sent or polite decline)
  // and user sends another short closing acknowledgment ("Oke kak siap", "Makasih ya kak", "🙏"),
  // silently skip replying so we never loop "Terima kasih kembali" twice!
  if (
    existingConv.funnelStage === "PAUSED_POLITE" &&
    isPostLinkClosingAck(msgText)
  ) {
    console.log(
      `🤐 [AI CS DM] Ignoring closing acknowledgment after PAUSED_POLITE from sender ${senderId}.`
    );
    return true;
  }

  await scheduleAiCsDmReply({
    account,
    rule: existingConv.rule,
    ruleConfig,
    existingConv,
    origin,
    senderId,
    senderUsername,
    senderFirstName,
    msgText,
    messageId,
    triggerSource: isStoryInteraction ? "STORY_REPLY" : "DM",
    storyId,
  });

  return true;
}

/**
 * Enqueues a single conversational AI CS turn:
 * 1. Persists the incoming user message immediately (enabling smart batching).
 * 2. Registers Next.js `after()` to sleep a randomized natural delay, re-verify
 *    `lastUserMessageId` & takeover status, generate a Groq response, and send via Meta Graph.
 */
export async function scheduleAiCsDmReply(params: {
  account: WebhookAccountContext;
  rule: Pick<InstagramAutomationRule, "id" | "name" | "dmMessage" | "isActive" | "triggerType">;
  ruleConfig: ParsedRuleConfig;
  existingConv?: InstagramAiConversation | null;
  origin: string;
  senderId: string;
  senderUsername: string;
  senderFirstName?: string;
  msgText: string;
  messageId?: string;
  triggerSource?: AiCsTriggerSource;
  storyId?: string | null;
}): Promise<void> {
  const {
    account,
    rule,
    ruleConfig,
    existingConv: providedConv,
    origin,
    senderId,
    senderUsername,
    senderFirstName,
    msgText,
    messageId,
    triggerSource = "DM",
    storyId = null,
  } = params;

  const aiConfig = normalizeAiCsConfig(ruleConfig.aiCsConfig);
  const effectiveMsgId =
    messageId || `dm_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const now = new Date();

  const existingConv =
    providedConv !== undefined
      ? providedConv
      : await prisma.instagramAiConversation.findUnique({
          where: {
            accountId_senderId: {
              accountId: account.id,
              senderId,
            },
          },
        });

  // Deduplicate exact webhook retry for same messageId
  if (messageId && existingConv?.lastUserMessageId === messageId) {
    console.log(
      `⏩ [AI CS DM] Duplicate messageId ${messageId} already queued for sender ${senderId}. Skipping.`
    );
    return;
  }

  // Respect active Human Takeover even on keyword match
  if (
    existingConv?.humanTakeoverUntil &&
    new Date(existingConv.humanTakeoverUntil).getTime() > Date.now()
  ) {
    console.log(
      `⏸️ [AI CS DM] Human Takeover active for sender ${senderId}. Skipping AI trigger.`
    );
    return;
  }

  // Determine if this starts a fresh session (new conversation, >24h stale, or switched to a different rule)
  const isStale =
    !existingConv ||
    Date.now() -
      new Date(existingConv.lastUserMessageAt || existingConv.updatedAt).getTime() >
      DAY_MS ||
    (existingConv.ruleId && existingConv.ruleId !== rule.id);

  let history: AiCsChatMessage[] = isStale
    ? []
    : parseHistorySafe(existingConv.messagesJson);

  let nextStageForStorage: AiCsFunnelStage = isStale
    ? "TANYA"
    : ((existingConv.funnelStage as AiCsFunnelStage) || "TANYA");

  // If user re-engages substantively after PAUSED_POLITE, smoothly reopen at TANYA
  if (nextStageForStorage === "PAUSED_POLITE") {
    nextStageForStorage = "TANYA";
  }

  const linkSentCount = isStale ? 0 : Number(existingConv.linkSentCount) || 0;

  // Check 24h anti-spam reply budget
  const windowExpired =
    !existingConv?.replyWindowStart ||
    Date.now() - new Date(existingConv.replyWindowStart).getTime() > DAY_MS;
  const currentReplyCount24h = windowExpired
    ? 0
    : Number(existingConv?.replyCount24h) || 0;

  if (currentReplyCount24h >= aiConfig.maxRepliesPer24h) {
    console.warn(
      `🛑 [AI CS DM] 24h reply cap (${aiConfig.maxRepliesPer24h}) reached for sender ${senderId} on rule "${rule.name}". Skipping.`
    );
    return;
  }

  // Append incoming user message immediately so consecutive messages batch cleanly
  history.push({
    role: "user",
    text: msgText.slice(0, 800),
    timestamp: now.toISOString(),
  });
  history = history.slice(-16);

  const savedConv = await prisma.instagramAiConversation.upsert({
    where: {
      accountId_senderId: {
        accountId: account.id,
        senderId,
      },
    },
    create: {
      accountId: account.id,
      ruleId: rule.id,
      senderId,
      senderUsername: senderUsername || "pengguna",
      funnelStage: nextStageForStorage,
      messagesJson: JSON.stringify(history),
      botSentMessageIds: [],
      linkSentCount: 0,
      replyCount24h: 0,
      replyWindowStart: now,
      lastUserMessageId: effectiveMsgId,
      lastUserMessageAt: now,
      humanTakeoverUntil: null,
    },
    update: {
      ruleId: rule.id,
      senderUsername: senderUsername || existingConv?.senderUsername || "pengguna",
      funnelStage: nextStageForStorage,
      messagesJson: JSON.stringify(history),
      linkSentCount,
      replyCount24h: currentReplyCount24h,
      replyWindowStart: windowExpired ? now : existingConv?.replyWindowStart || now,
      lastUserMessageId: effectiveMsgId,
      lastUserMessageAt: now,
      ...(isStale ? { botSentMessageIds: [], humanTakeoverUntil: null } : {}),
    },
  });

  const delayMs = getRandomDelayMs(aiConfig.delayRange);
  console.log(
    `⏳ [AI CS DM] Queued background reply for @${account.username} -> sender ${senderId} (rule: "${rule.name}", stage: ${nextStageForStorage}, delay: ${(delayMs / 1000).toFixed(1)}s)`
  );

  // Schedule non-blocking background execution via Next.js 16 after()
  // Meta webhook receives 200 OK immediately with zero retry storms!
  after(async () => {
    const sendKey = `${account.id}:${senderId}`;
    try {
      await sleep(delayMs);

      // Re-fetch latest conversation state after delay (Smart Batching + Takeover + Active Guard)
      const freshConv = await prisma.instagramAiConversation.findUnique({
        where: { id: savedConv.id },
        include: { rule: true },
      });

      if (!freshConv || !freshConv.rule || !freshConv.rule.isActive) {
        console.log(
          `⏩ [AI CS DM] Rule paused/removed during delay for sender ${senderId}. Aborting.`
        );
        return;
      }

      // Smart Message Batching check: if user sent another DM while we waited,
      // abort this older worker and let the newest worker reply to ALL messages together!
      if (freshConv.lastUserMessageId !== effectiveMsgId) {
        console.log(
          `📦 [AI CS DM] Newer DM arrived during delay for sender ${senderId}. Batching into latest worker.`
        );
        return;
      }

      if (
        freshConv.humanTakeoverUntil &&
        new Date(freshConv.humanTakeoverUntil).getTime() > Date.now()
      ) {
        console.log(
          `🤝 [AI CS DM] Owner took over during delay for sender ${senderId}. Aborting AI reply.`
        );
        return;
      }

      const freshRuleCfg = parseRuleConfigSafe(freshConv.rule.dmMessage);
      if (freshRuleCfg.dmReplyMode !== "AI_CS") {
        return;
      }
      const freshAiConfig = normalizeAiCsConfig(freshRuleCfg.aiCsConfig);

      const freshWindowExpired =
        !freshConv.replyWindowStart ||
        Date.now() - new Date(freshConv.replyWindowStart).getTime() > DAY_MS;
      const freshReplyCount = freshWindowExpired
        ? 0
        : Number(freshConv.replyCount24h) || 0;

      if (freshReplyCount >= freshAiConfig.maxRepliesPer24h) {
        console.warn(
          `🛑 [AI CS DM] 24h reply cap reached after delay for sender ${senderId}.`
        );
        return;
      }

      const freshHistory = parseHistorySafe(freshConv.messagesJson);
      const latestUserMessages = freshHistory.filter((m) => m.role === "user");
      const latestUserText =
        latestUserMessages[latestUserMessages.length - 1]?.text || msgText;

      // Resolve user's Groq API key (loaded via resolveAccountForEntry or queried cleanly)
      let userGroqApiKey: string | null = account.user?.groqApiKey ?? null;
      if (account.user?.groqApiKey === undefined && account.userId) {
        const u = await prisma.user.findUnique({
          where: { id: account.userId },
          select: { groqApiKey: true },
        });
        userGroqApiKey = u?.groqApiKey || null;
      }

      const aiResult = await generateAiCsReply({
        config: freshAiConfig,
        history: freshHistory,
        currentStage: (freshConv.funnelStage as AiCsFunnelStage) || "TANYA",
        linkSentCount: Number(freshConv.linkSentCount) || 0,
        userMessage: latestUserText,
        senderUsername: freshConv.senderUsername || senderUsername,
        senderFirstName: senderFirstName || freshConv.senderUsername || senderUsername,
        userGroqApiKey,
        triggerSource,
      });

      // Ensure 1 log row per (conversation, rule) session so DM & Story Terkirim / Klik / CTR
      // metrics AND Story Mention frequency cooldown stay isolated and accurate
      const convLogCommentId = `ai_conv_${freshConv.id}_${freshConv.rule.id}`;
      const legacyConvLogCommentId = `ai_conv_${freshConv.id}`;
      let convLog = await prisma.instagramAutomationLog.findFirst({
        where: {
          accountId: account.id,
          ruleId: freshConv.rule.id,
          commentId: { in: [convLogCommentId, legacyConvLogCommentId] },
        },
      });

      const isStoryRule = isStoryTriggerType(freshConv.rule.triggerType);
      const logPrefix =
        freshConv.rule.triggerType === "STORY_MENTION"
          ? "[AI CS Story Mention]"
          : isStoryRule
          ? "[AI CS Story]"
          : "[AI CS]";

      if (!convLog) {
        convLog = await prisma.instagramAutomationLog.create({
          data: {
            accountId: account.id,
            ruleId: freshConv.rule.id,
            fromUsername: freshConv.senderUsername || senderUsername || "pengguna",
            commentText: `${logPrefix} ${latestUserText.slice(0, 170)}`,
            commentId: convLogCommentId,
            replyCommentStatus: "SKIPPED",
            dmStatus: "SENT",
            errorMessage: stringifyLogMeta({
              senderId,
              isDmTrigger: !isStoryRule,
              isStory: isStoryRule,
              storyId: storyId || (freshConv.rule.triggerType === "STORY_MENTION" ? "story_mention" : undefined),
              isAiCs: true,
              funnelStage: aiResult.nextStage,
              modelUsed: aiResult.modelUsed,
              turnsCount: 1,
              sentAt: new Date().toISOString(),
            }),
          },
        });
      } else if (triggerSource === "STORY_MENTION") {
        // Refresh cooldown timestamp when a fresh Story Mention triggers an existing AI CS conversation
        await prisma.instagramAutomationLog
          .update({
            where: { id: convLog.id },
            data: { createdAt: new Date() },
          })
          .catch(() => {});
      }

      // Guard echo detector BOTH in-memory AND in PostgreSQL BEFORE calling Meta Graph API
      // so any parallel Vercel Serverless instance receiving `is_echo` immediately recognizes our bot!
      botActiveSendingUntil.set(sendKey, Date.now() + 35_000);
      const cleanPrevBotIds = stripSendingLockMarkers(
        Array.isArray(freshConv.botSentMessageIds) ? freshConv.botSentMessageIds : []
      );
      const sentMids: string[] = [];

      const persistSendingState = async (ttlMs: number) => {
        const merged = Array.from(new Set([...cleanPrevBotIds, ...sentMids])).slice(-28);
        if (ttlMs > 0) {
          merged.push(buildSendingLockMarker(ttlMs));
        }
        await prisma.instagramAiConversation
          .update({
            where: { id: freshConv.id },
            data: { botSentMessageIds: merged },
          })
          .catch(() => {});
      };

      await persistSendingState(35_000);

      // Show typing indicator ("typing_on") for natural human pacing (best-effort)
      await postToMetaGraph(
        `/me/messages`,
        {
          recipient: { id: senderId },
          sender_action: "typing_on",
        },
        account.accessToken
      ).catch(() => {});
      await sleep(1200);

      let allSentOk = true;
      let lastFailureReason = "";
      let linkDelivered = false;

      for (let i = 0; i < aiResult.replies.length; i++) {
        const bubbleText = aiResult.replies[i];
        const isLastBubble = i === aiResult.replies.length - 1;
        const attachLinkNow =
          isLastBubble &&
          aiResult.shouldSendLink &&
          Boolean(freshAiConfig.productUrl && freshAiConfig.productUrl.trim());

        let messagePayload: Record<string, unknown> = { text: bubbleText };
        let finalDeliveryUrl = "";
        const linkFormat = freshAiConfig.linkDeliveryFormat;

        if (attachLinkNow) {
          const btnTitle = (freshAiConfig.buttonLabel || "Lihat Detail & Akses")
            .trim()
            .slice(0, 20);
          const rawUrlWithProto = /^https?:\/\//i.test(freshAiConfig.productUrl.trim())
            ? freshAiConfig.productUrl.trim()
            : `https://${freshAiConfig.productUrl.trim()}`;
          finalDeliveryUrl = buildTrackedUrl(
            origin,
            rawUrlWithProto,
            freshConv.rule.id,
            freshAiConfig.enableLinkTracking,
            convLog.id,
            senderId,
            btnTitle,
            "AI CS Closing"
          );

          if (linkFormat === "TEXT_LINK") {
            messagePayload = {
              text: `${bubbleText}\n\n${finalDeliveryUrl}`.slice(0, 1000),
            };
          } else {
            messagePayload = buildButtonTemplateMessage(bubbleText, [
              {
                type: "web_url",
                url: finalDeliveryUrl,
                title: btnTitle,
              },
            ]);
          }
        }

        const sendRes = await postToMetaGraph(
          `/me/messages`,
          {
            recipient: { id: senderId },
            message: messagePayload,
          },
          account.accessToken
        );

        if (!sendRes.ok) {
          allSentOk = false;
          const errBody = await sendRes.json().catch(() => ({}));
          lastFailureReason =
            errBody?.error?.message || `Meta Graph HTTP ${sendRes.status}`;
          console.error(
            `❌ [AI CS DM] Failed sending bubble ${i + 1} to ${senderId}:`,
            errBody
          );
          break;
        } else {
          const okBody = await sendRes.json().catch(() => ({}));
          const mid = okBody?.message_id;
          if (mid) {
            recordRecentBotMid(mid);
            sentMids.push(String(mid));
            // Persist each sent message_id immediately to DB BEFORE sleeping between bubbles
            await persistSendingState(35_000);
          }
          if (attachLinkNow) {
            linkDelivered = true;
          }
        }

        // Hybrid mode ("BUTTON_AND_TEXT"): send 1 short plain-text fallback URL bubble
        // so IG Lite / outdated IG mobile apps that fail to render Button Template still receive a clickable link!
        if (
          attachLinkNow &&
          linkFormat === "BUTTON_AND_TEXT" &&
          finalDeliveryUrl
        ) {
          await postToMetaGraph(
            `/me/messages`,
            {
              recipient: { id: senderId },
              sender_action: "typing_on",
            },
            account.accessToken
          ).catch(() => {});
          await sleep(1200);

          const fallbackText =
            freshAiConfig.toneStyle === "AKRAB_LOGUE"
              ? `Kalau tombol di atas belum muncul di aplikasi IG-nya, bisa langsung klik lewat sini ya 👇\n${finalDeliveryUrl}`
              : `Kalau tombol di atas belum muncul di aplikasi IG-nya, bisa langsung klik link ini ya kak 👇\n${finalDeliveryUrl}`;

          const fallbackRes = await postToMetaGraph(
            `/me/messages`,
            {
              recipient: { id: senderId },
              message: { text: fallbackText.slice(0, 1000) },
            },
            account.accessToken
          );
          if (fallbackRes.ok) {
            const fbBody = await fallbackRes.json().catch(() => ({}));
            if (fbBody?.message_id) {
              recordRecentBotMid(fbBody.message_id);
              sentMids.push(String(fbBody.message_id));
              await persistSendingState(15_000);
            }
          }
        }

        if (!isLastBubble) {
          await postToMetaGraph(
            `/me/messages`,
            {
              recipient: { id: senderId },
              sender_action: "typing_on",
            },
            account.accessToken
          ).catch(() => {});
          await sleep(1500);
        }
      }

      // Keep a short 5s post-send grace lock in DB + memory for any late-arriving Meta echo,
      // while allowing real manual owner replies (>5s later) to trigger Human Takeover cleanly
      botActiveSendingUntil.set(sendKey, Date.now() + 5000);

      // Persist updated conversation history, botSentMessageIds, stage, and counters
      const updatedHistory: AiCsChatMessage[] = [...freshHistory];
      if (allSentOk) {
        for (let i = 0; i < aiResult.replies.length; i++) {
          updatedHistory.push({
            role: "assistant",
            text: aiResult.replies[i],
            timestamp: new Date().toISOString(),
            stage: aiResult.nextStage,
            sentLink: i === aiResult.replies.length - 1 && linkDelivered,
          });
        }
      }

      const mergedBotIds = [
        ...Array.from(new Set([...cleanPrevBotIds, ...sentMids])).slice(-28),
        buildSendingLockMarker(5000),
      ];

      const isHandoverTriggered =
        allSentOk &&
        (aiResult.shouldHandoverAdmin || aiResult.nextStage === "HANDOVER_ADMIN");
      const autoHandoverUntil = isHandoverTriggered
        ? new Date(Date.now() + freshAiConfig.humanTakeoverHours * 60 * 60 * 1000)
        : undefined;

      await prisma.instagramAiConversation.update({
        where: { id: freshConv.id },
        data: {
          funnelStage: allSentOk ? aiResult.nextStage : freshConv.funnelStage,
          messagesJson: JSON.stringify(updatedHistory.slice(-16)),
          botSentMessageIds: mergedBotIds,
          linkSentCount:
            (Number(freshConv.linkSentCount) || 0) + (linkDelivered ? 1 : 0),
          replyCount24h: allSentOk ? freshReplyCount + 1 : freshReplyCount,
          replyWindowStart: freshWindowExpired
            ? new Date()
            : freshConv.replyWindowStart || new Date(),
          ...(autoHandoverUntil ? { humanTakeoverUntil: autoHandoverUntil } : {}),
        },
      });

      // Update conversation log metadata (preserving any existing buttonClicks / read flags!)
      const existingMeta = parseLogMeta(convLog.errorMessage);
      const updatedMeta = {
        ...existingMeta,
        senderId,
        isDmTrigger: true,
        isAiCs: true,
        funnelStage: aiResult.nextStage,
        modelUsed: aiResult.modelUsed,
        latencyMs: aiResult.latencyMs,
        turnsCount: (Number(existingMeta.turnsCount) || 0) + (allSentOk ? 1 : 0),
        linkSent: Boolean(existingMeta.linkSent || linkDelivered),
        needsAdminAttention: Boolean(
          isHandoverTriggered || existingMeta.needsAdminAttention
        ),
        ...(isHandoverTriggered ? { handoverReason: aiResult.reason } : {}),
        lastReplyAt: new Date().toISOString(),
      };

      await prisma.instagramAutomationLog
        .update({
          where: { id: convLog.id },
          data: {
            commentText: isHandoverTriggered
              ? `[AI CS · HANDOVER ADMIN] ${latestUserText.slice(0, 150)}`
              : `[AI CS · ${aiResult.nextStage}] ${latestUserText.slice(0, 160)}`,
            dmStatus: allSentOk ? "SENT" : "FAILED",
            errorMessage: allSentOk
              ? stringifyLogMeta(updatedMeta)
              : lastFailureReason || "Gagal mengirim balasan AI CS",
          },
        })
        .catch(() => {});

      console.log(
        `✅ [AI CS DM] Replied to ${senderId} (${aiResult.replies.length} bubble, stage: ${aiResult.nextStage}, link: ${linkDelivered}, handover: ${isHandoverTriggered}, model: ${aiResult.modelUsed}, ${aiResult.latencyMs}ms)`
      );
    } catch (bgErr: unknown) {
      botActiveSendingUntil.delete(sendKey);
      const message = bgErr instanceof Error ? bgErr.message : String(bgErr);
      console.error(
        `❌ [AI CS DM] Background worker error for sender ${senderId}:`,
        message
      );
    }
  });
}
