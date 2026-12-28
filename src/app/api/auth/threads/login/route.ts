import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/auth";
import crypto from "crypto";

export async function GET(request: NextRequest) {
  const session = await auth();
  const origin = request.nextUrl.origin || process.env.NEXTAUTH_URL || "https://www.ruangcreativemuslim.com";

  if (!session?.user?.id) {
    const loginUrl = new URL("/login", origin);
    loginUrl.searchParams.set("redirect", "/ruang-automation?platform=threads");
    return NextResponse.redirect(loginUrl);
  }

  const clientId = process.env.THREADS_CLIENT_ID;
  if (!clientId) {
    return NextResponse.redirect(
      new URL("/ruang-automation?platform=threads&error=missing_credentials", origin)
    );
  }

  const agentId = request.nextUrl.searchParams.get("agentId");
  const state = crypto.randomBytes(16).toString("hex");

  let redirectUri = `${origin}/api/auth/threads/callback`;
  if (process.env.THREADS_REDIRECT_URI) {
    if (origin.includes("localhost") || !process.env.THREADS_REDIRECT_URI.includes("localhost")) {
      redirectUri = process.env.THREADS_REDIRECT_URI;
    }
  }

  const scopes = [
    "threads_basic",
    "threads_read_replies",
    "threads_manage_replies",
    "threads_content_publish",
  ].join(",");

  const authUrl = `https://threads.net/oauth/authorize?client_id=${encodeURIComponent(
    clientId
  )}&redirect_uri=${encodeURIComponent(redirectUri)}&scope=${encodeURIComponent(
    scopes
  )}&response_type=code&state=${state}`;

  const response = NextResponse.redirect(authUrl);

  response.cookies.set("threads_oauth_state", state, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: 600,
  });

  if (agentId && agentId !== "undefined" && agentId !== "null") {
    response.cookies.set("threads_oauth_agent_id", agentId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      path: "/",
      maxAge: 600,
    });
  } else {
    response.cookies.delete("threads_oauth_agent_id");
  }

  return response;
}
