// src/app/api/ruang-automation/ai-cs-simulate/route.ts
import { NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { generateAiCsReply } from "@/lib/ai/instagramAiCs";
import {
  AiCsChatMessage,
  AiCsConfig,
  AiCsFunnelStage,
  AiCsTriggerSource,
  normalizeAiCsConfig,
} from "@/lib/ai/instagramAiCsTypes";

export const maxDuration = 30;

export async function POST(req: Request) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { success: false, error: "Sesi login diperlukan untuk menjalankan simulator AI CS." },
        { status: 401 }
      );
    }

    const body = await req.json().catch(() => null);
    if (!body || typeof body !== "object") {
      return NextResponse.json(
        { success: false, error: "Payload request tidak valid." },
        { status: 400 }
      );
    }

    const userMessage =
      typeof body.userMessage === "string" ? body.userMessage.trim() : "";
    if (!userMessage) {
      return NextResponse.json(
        { success: false, error: "Pesan simulasi tidak boleh kosong." },
        { status: 400 }
      );
    }

    const config = normalizeAiCsConfig(body.config as Partial<AiCsConfig>);
    const history: AiCsChatMessage[] = Array.isArray(body.history)
      ? body.history.slice(-14)
      : [];
    const currentStage: AiCsFunnelStage =
      typeof body.currentStage === "string"
        ? (body.currentStage as AiCsFunnelStage)
        : "TANYA";
    const linkSentCount = Number(body.linkSentCount) || 0;
    const senderUsername =
      typeof body.senderUsername === "string" ? body.senderUsername : "calon_pembeli";
    const senderFirstName =
      typeof body.senderFirstName === "string" && body.senderFirstName.trim()
        ? body.senderFirstName.trim()
        : "Kak Harits";
    const triggerSource: AiCsTriggerSource =
      body.triggerSource === "STORY_REPLY" || body.triggerSource === "STORY_MENTION"
        ? body.triggerSource
        : "DM";

    // Hybrid Groq API key lookup: user's personal Groq key first, fallback to system Groq key
    const dbUser = await prisma.user.findUnique({
      where: { id: session.user.id },
      select: { groqApiKey: true },
    });

    const result = await generateAiCsReply({
      config,
      history,
      currentStage,
      linkSentCount,
      userMessage,
      senderUsername,
      senderFirstName,
      userGroqApiKey: dbUser?.groqApiKey || null,
      triggerSource,
    });

    return NextResponse.json({
      success: true,
      replies: result.replies,
      nextStage: result.nextStage,
      shouldSendLink: result.shouldSendLink,
      shouldPausePolite: result.shouldPausePolite,
      shouldHandoverAdmin: result.shouldHandoverAdmin,
      reason: result.reason,
      modelUsed: result.modelUsed,
      latencyMs: result.latencyMs,
      simulatedDelayRange: config.delayRange,
    });
  } catch (error: unknown) {
    const message =
      error instanceof Error
        ? error.message
        : "Gagal memproses respon AI CS. Pastikan API Key Groq aktif.";
    console.error("[API ai-cs-simulate] Error:", error);
    return NextResponse.json(
      {
        success: false,
        error: message,
      },
      { status: 500 }
    );
  }
}
