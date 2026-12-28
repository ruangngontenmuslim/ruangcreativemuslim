// Meta Threads Graph API client (v1.0)
// Handles 60-day OAuth token exchange, profile fetch, feed posts,
// mandatory 2-step comment reply publishing, reply moderation (hide/unhide), and quota checks.

const THREADS_GRAPH_BASE = "https://graph.threads.net/v1.0";

export interface ThreadsProfile {
  id: string;
  username: string;
  name: string | null;
  profilePicUrl: string | null;
  biography: string | null;
}

export interface ThreadsMediaPost {
  id: string;
  mediaType: string;
  text: string;
  timestamp: string;
  dateFormatted: string;
  permalink: string;
  shortcode: string;
  isReply: boolean;
  mediaUrl: string | null;
  thumbnailUrl: string | null;
}

export interface ThreadsPublishingQuota {
  quotaUsage: number;
  quotaTotal: number;
  replyQuotaUsage: number;
  replyQuotaTotal: number;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export async function exchangeThreadsCodeForLongLivedToken(params: {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
  code: string;
}): Promise<{ accessToken: string; expiresInSeconds: number; userId?: string }> {
  const cleanCode = params.code.replace(/#_$/, "").trim();

  const formData = new URLSearchParams();
  formData.append("client_id", params.clientId);
  formData.append("client_secret", params.clientSecret);
  formData.append("grant_type", "authorization_code");
  formData.append("redirect_uri", params.redirectUri);
  formData.append("code", cleanCode);

  const shortRes = await fetch("https://graph.threads.net/oauth/access_token", {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: formData.toString(),
    cache: "no-store",
  });

  const shortJson = await shortRes.json().catch(() => ({}));
  if (!shortRes.ok || !shortJson.access_token) {
    throw new Error(
      shortJson?.error_message ||
        shortJson?.error?.message ||
        "Gagal menukarkan authorization code ke short-lived token Threads."
    );
  }

  let finalToken = String(shortJson.access_token);
  let expiresIn = 3600;
  const userId = shortJson.user_id ? String(shortJson.user_id) : undefined;

  // Exchange short-lived token for 60-day long-lived token
  try {
    const llUrl = `https://graph.threads.net/access_token?grant_type=th_exchange_token&client_secret=${encodeURIComponent(
      params.clientSecret
    )}&access_token=${encodeURIComponent(finalToken)}`;
    const llRes = await fetch(llUrl, { cache: "no-store" });
    const llJson = await llRes.json().catch(() => ({}));
    if (llRes.ok && llJson.access_token) {
      finalToken = String(llJson.access_token);
      expiresIn = Number(llJson.expires_in) || 60 * 24 * 60 * 60;
    }
  } catch (err) {
    console.warn("[Threads OAuth] Long-lived token exchange warning:", err);
  }

  return {
    accessToken: finalToken,
    expiresInSeconds: expiresIn,
    userId,
  };
}

export async function getThreadsProfile(accessToken: string): Promise<ThreadsProfile> {
  const fields = "id,username,name,threads_profile_picture_url,threads_biography";
  const res = await fetch(
    `${THREADS_GRAPH_BASE}/me?fields=${encodeURIComponent(fields)}&access_token=${encodeURIComponent(
      accessToken
    )}`,
    { cache: "no-store" }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok || !data.id) {
    throw new Error(
      data?.error?.message || "Token Threads tidak valid atau gagal membaca profil akun."
    );
  }

  return {
    id: String(data.id),
    username: data.username || "threads_user",
    name: data.name || null,
    profilePicUrl: data.threads_profile_picture_url || null,
    biography: data.threads_biography || null,
  };
}

export async function getThreadsPostText(
  threadId: string,
  accessToken: string
): Promise<string | null> {
  try {
    const res = await fetch(
      `${THREADS_GRAPH_BASE}/${encodeURIComponent(
        threadId
      )}?fields=id,text,username&access_token=${encodeURIComponent(accessToken)}`,
      { cache: "no-store" }
    );
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    return typeof data?.text === "string" ? data.text : null;
  } catch {
    return null;
  }
}

export async function getThreadsUserPosts(
  accessToken: string,
  limit = 15
): Promise<ThreadsMediaPost[]> {
  const fields =
    "id,media_type,text,timestamp,permalink,shortcode,is_reply,media_url,thumbnail_url";
  const res = await fetch(
    `${THREADS_GRAPH_BASE}/me/threads?fields=${encodeURIComponent(
      fields
    )}&limit=${limit}&access_token=${encodeURIComponent(accessToken)}`,
    { cache: "no-store" }
  );

  const json = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      json?.error?.message || "Gagal mengambil daftar postingan Threads dari Meta API."
    );
  }

  const rawItems: any[] = Array.isArray(json.data) ? json.data : [];
  return rawItems
    .filter((item) => !item.is_reply)
    .map((item) => {
      const dt = item.timestamp ? new Date(item.timestamp) : new Date();
      return {
        id: String(item.id),
        mediaType: item.media_type || "TEXT_POST",
        text: item.text || "",
        timestamp: item.timestamp || new Date().toISOString(),
        dateFormatted: dt.toLocaleDateString("id-ID", {
          day: "numeric",
          month: "short",
          year: "numeric",
        }),
        permalink: item.permalink || "",
        shortcode: item.shortcode || "",
        isReply: Boolean(item.is_reply),
        mediaUrl: item.media_url || null,
        thumbnailUrl: item.thumbnail_url || null,
      };
    });
}

export async function getThreadsPublishingQuota(
  threadsUserId: string,
  accessToken: string
): Promise<ThreadsPublishingQuota> {
  const fallback: ThreadsPublishingQuota = {
    quotaUsage: 0,
    quotaTotal: 250,
    replyQuotaUsage: 0,
    replyQuotaTotal: 1000,
  };

  try {
    const res = await fetch(
      `${THREADS_GRAPH_BASE}/${encodeURIComponent(
        threadsUserId || "me"
      )}/threads_publishing_limit?fields=quota_usage,config,reply_quota_usage,reply_config&access_token=${encodeURIComponent(
        accessToken
      )}`,
      { cache: "no-store" }
    );
    if (!res.ok) return fallback;
    const json = await res.json().catch(() => null);
    const entry = Array.isArray(json?.data) ? json.data[0] : json;
    if (!entry) return fallback;

    return {
      quotaUsage: Number(entry.quota_usage) || 0,
      quotaTotal: Number(entry.config?.quota_total) || 250,
      replyQuotaUsage: Number(entry.reply_quota_usage) || 0,
      replyQuotaTotal: Number(entry.reply_config?.quota_total) || 1000,
    };
  } catch {
    return fallback;
  }
}

/**
 * Publishes a public reply on Threads using Meta's mandatory 2-step flow:
 * 1) POST /me/threads (media_type=TEXT, text <= 500 chars, reply_to_id)
 * 2) Poll container status until FINISHED
 * 3) POST /{threadsUserId}/threads_publish (creation_id)
 */
export async function publishThreadsReply(params: {
  threadsUserId?: string | null;
  accessToken: string;
  replyToId: string;
  text: string;
}): Promise<{ containerId: string; publishedReplyId: string }> {
  const cleanText = params.text.trim().slice(0, 500);
  if (!cleanText) {
    throw new Error("Teks balasan Threads tidak boleh kosong.");
  }

  // Step 1: Create reply media container
  const createBody = new URLSearchParams({
    media_type: "TEXT",
    text: cleanText,
    reply_to_id: params.replyToId,
    access_token: params.accessToken,
  });

  const createRes = await fetch(`${THREADS_GRAPH_BASE}/me/threads`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: createBody.toString(),
    cache: "no-store",
  });

  const createData = await createRes.json().catch(() => ({}));
  if (!createRes.ok || !createData.id) {
    throw new Error(
      createData?.error?.message || "Gagal membuat container balasan Threads."
    );
  }

  const containerId = String(createData.id);

  // Step 2: Poll container status before publishing (recommended by Meta)
  let containerReady = false;
  for (let attempt = 0; attempt < 5; attempt++) {
    await sleep(attempt === 0 ? 2500 : 3500);
    try {
      const statusRes = await fetch(
        `${THREADS_GRAPH_BASE}/${encodeURIComponent(
          containerId
        )}?fields=status,error_message&access_token=${encodeURIComponent(params.accessToken)}`,
        { cache: "no-store" }
      );
      if (statusRes.ok) {
        const statusData = await statusRes.json().catch(() => ({}));
        if (statusData.status === "FINISHED" || statusData.status === "PUBLISHED") {
          containerReady = true;
          break;
        }
        if (statusData.status === "ERROR" || statusData.status === "EXPIRED") {
          throw new Error(
            statusData.error_message || `Container Threads gagal (${statusData.status}).`
          );
        }
      }
    } catch (err: any) {
      if (err?.message?.includes("Container Threads gagal")) throw err;
    }
  }

  if (!containerReady) {
    await sleep(1500);
  }

  // Step 3: Publish container
  const targetId = params.threadsUserId ? encodeURIComponent(params.threadsUserId) : "me";
  const publishBody = new URLSearchParams({
    creation_id: containerId,
    access_token: params.accessToken,
  });

  const publishRes = await fetch(`${THREADS_GRAPH_BASE}/${targetId}/threads_publish`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded" },
    body: publishBody.toString(),
    cache: "no-store",
  });

  const publishData = await publishRes.json().catch(() => ({}));
  if (!publishRes.ok || !publishData.id) {
    throw new Error(
      publishData?.error?.message || "Gagal mempublikasikan balasan container Threads."
    );
  }

  return {
    containerId,
    publishedReplyId: String(publishData.id),
  };
}

export async function manageThreadsReplyVisibility(params: {
  replyId: string;
  hide: boolean;
  accessToken: string;
}): Promise<boolean> {
  const body = new URLSearchParams({
    hide: params.hide ? "true" : "false",
    access_token: params.accessToken,
  });

  const res = await fetch(
    `${THREADS_GRAPH_BASE}/${encodeURIComponent(params.replyId)}/manage_reply`,
    {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: body.toString(),
      cache: "no-store",
    }
  );

  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(
      data?.error?.message || "Gagal mengubah visibilitas komentar Threads."
    );
  }

  return Boolean(data.success ?? true);
}
