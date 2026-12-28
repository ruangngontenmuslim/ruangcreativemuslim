import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { revalidatePath, revalidateTag } from "next/cache";
import { isAdminEmail } from "@/lib/admin";
import {
  exchangeThreadsCodeForLongLivedToken,
  getThreadsProfile,
} from "@/lib/threadsApi";

export async function GET(request: NextRequest) {
  const origin =
    request.nextUrl.origin ||
    process.env.NEXTAUTH_URL ||
    "https://www.ruangcreativemuslim.com";
  const session = await auth();

  if (!session?.user?.id) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("redirect", "/ruang-automation?platform=threads");
    return NextResponse.redirect(loginUrl);
  }

  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const error = searchParams.get("error");
  const errorReason = searchParams.get("error_reason");

  const makeRedirect = (params: Record<string, string>) => {
    const url = new URL("/ruang-automation", origin);
    url.searchParams.set("platform", "threads");
    for (const [k, v] of Object.entries(params)) {
      url.searchParams.set(k, v);
    }
    return url;
  };

  if (error || errorReason) {
    return NextResponse.redirect(makeRedirect({ error: "cancelled" }));
  }

  if (!code) {
    return NextResponse.redirect(makeRedirect({ error: "no_code" }));
  }

  const storedState = request.cookies.get("threads_oauth_state")?.value;
  if (process.env.NODE_ENV === "production" && (!storedState || storedState !== state)) {
    return NextResponse.redirect(makeRedirect({ error: "invalid_state" }));
  }

  const clientId = process.env.THREADS_CLIENT_ID;
  const clientSecret = process.env.THREADS_CLIENT_SECRET;

  if (!clientId || !clientSecret) {
    return NextResponse.redirect(makeRedirect({ error: "missing_credentials" }));
  }

  let redirectUri = `${origin}/api/auth/threads/callback`;
  if (process.env.THREADS_REDIRECT_URI) {
    if (origin.includes("localhost") || !process.env.THREADS_REDIRECT_URI.includes("localhost")) {
      redirectUri = process.env.THREADS_REDIRECT_URI;
    }
  }

  try {
    const { accessToken, expiresInSeconds } = await exchangeThreadsCodeForLongLivedToken({
      clientId,
      clientSecret,
      redirectUri,
      code,
    });

    const profile = await getThreadsProfile(accessToken);
    const tokenExpiresAt = new Date(Date.now() + expiresInSeconds * 1000);
    const userId = session.user.id;
    const isAdmin = isAdminEmail(session.user.email);
    const targetAgentIdCookie = request.cookies.get("threads_oauth_agent_id")?.value;

    const userRecord = await prisma.user.findUnique({
      where: { id: userId },
      select: { role: true, threadsAgentLimit: true, proThreadsExpiredAt: true },
    });
    const isUserAdmin = isAdmin || userRecord?.role === "ADMIN";
    const allowedLimit = isUserAdmin ? 999 : userRecord?.threadsAgentLimit || 1;

    let existingAgent: any = null;
    if (targetAgentIdCookie) {
      existingAgent = await (prisma as any).threadsAccount.findFirst({
        where: { id: targetAgentIdCookie, userId },
      });
    }

    if (!existingAgent) {
      existingAgent = await (prisma as any).threadsAccount.findFirst({
        where: {
          userId,
          OR: [
            { threadsUserId: profile.id },
            { boundThreadsUserId: profile.id },
            { threadsUserId: { startsWith: "pending_" } },
            { threadsUserId: { startsWith: "unlinked_" } },
          ],
        },
        orderBy: { updatedAt: "desc" },
      });
    }

    let boundAccountId: string;

    if (existingAgent) {
      if (
        !isUserAdmin &&
        existingAgent.boundThreadsUserId &&
        existingAgent.boundThreadsUserId !== profile.id
      ) {
        return NextResponse.redirect(
          makeRedirect({
            error: "account_mismatch",
            boundUsername: existingAgent.boundUsername || existingAgent.username || "sebelumnya",
            attemptedUsername: profile.username,
          })
        );
      }

      const conflicts = await (prisma as any).threadsAccount.findMany({
        where: {
          threadsUserId: profile.id,
          id: { not: existingAgent.id },
        },
      });
      for (const conflict of conflicts) {
        await (prisma as any).threadsAccount.update({
          where: { id: conflict.id },
          data: {
            threadsUserId: `unlinked_${conflict.id}_${Date.now()}`,
            accessToken: "",
            isActive: false,
          },
        });
      }

      const updated = await (prisma as any).threadsAccount.update({
        where: { id: existingAgent.id },
        data: {
          userId,
          threadsUserId: profile.id,
          boundThreadsUserId: existingAgent.boundThreadsUserId || profile.id,
          boundUsername: existingAgent.boundUsername || profile.username,
          username: profile.username,
          name: existingAgent.name && !existingAgent.name.startsWith("@")
            ? existingAgent.name
            : profile.name || `@${profile.username}`,
          profilePicUrl: profile.profilePicUrl,
          biography: profile.biography,
          accessToken,
          tokenExpiresAt,
          isActive: true,
        },
      });
      boundAccountId = updated.id;
    } else {
      const currentCount = await (prisma as any).threadsAccount.count({ where: { userId } });
      if (!isUserAdmin && currentCount >= allowedLimit) {
        return NextResponse.redirect(makeRedirect({ error: "agent_limit_reached" }));
      }

      const created = await (prisma as any).threadsAccount.create({
        data: {
          userId,
          threadsUserId: profile.id,
          boundThreadsUserId: profile.id,
          boundUsername: profile.username,
          username: profile.username,
          name: profile.name || `@${profile.username}`,
          profilePicUrl: profile.profilePicUrl,
          biography: profile.biography,
          accessToken,
          tokenExpiresAt,
          isActive: true,
          expiredAt: userRecord?.proThreadsExpiredAt
            ? new Date(userRecord.proThreadsExpiredAt)
            : null,
        },
      });
      boundAccountId = created.id;
    }

    try {
      (revalidateTag as any)("threads-automation", "default");
      (revalidateTag as any)(`threads-automation-${userId}`, "default");
    } catch {}
    revalidatePath("/ruang-automation");

    const response = NextResponse.redirect(
      makeRedirect({
        connected: "true",
        username: profile.username,
        agentId: boundAccountId,
      })
    );
    response.cookies.delete("threads_oauth_state");
    response.cookies.delete("threads_oauth_agent_id");
    return response;
  } catch (err: any) {
    console.error("Meta Threads OAuth callback error:", err);
    return NextResponse.redirect(
      makeRedirect({
        error: encodeURIComponent(err.message || "Gagal menghubungkan akun Threads."),
      })
    );
  }
}
