import { NextRequest, NextResponse } from "next/server";

const ALLOWED_HOST_SUFFIXES = [
  ".cdninstagram.com",
  ".fbcdn.net",
  "instagram.com",
  ".facebook.com",
  ".fbsbx.com",
  ".tiktokcdn.com",
  ".tiktokcdn-us.com",
  ".tiktokcdn-eu.com",
  ".ytimg.com",
  ".ggpht.com",
  ".googleusercontent.com",
];

function isAllowedMediaHost(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:") return false;
    const host = parsed.hostname.toLowerCase();
    return ALLOWED_HOST_SUFFIXES.some(
      (suffix) => host === suffix.replace(/^\./, "") || host.endsWith(suffix)
    );
  } catch {
    return false;
  }
}

function isVideoMediaUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    const pathname = parsed.pathname.toLowerCase();
    if (/\.(mp4|m4v|webm|mov|m3u8)$/i.test(pathname)) return true;
    if (parsed.hostname.toLowerCase().startsWith("video")) return true;
    const mime =
      parsed.searchParams.get("mime_type") ||
      parsed.searchParams.get("efg") ||
      "";
    if (mime.toLowerCase().includes("video_")) return true;
    return false;
  } catch {
    return /\.mp4(\?|$)/i.test(rawUrl);
  }
}

// In-memory RAM cache for lightweight images to eliminate duplicate upstream fetches on scroll
interface ImageCacheItem {
  buffer: Buffer;
  contentType: string;
  expiresAt: number;
}

const memoryImageCache = new Map<string, ImageCacheItem>();
const MAX_CACHE_ENTRIES = 30;
const MAX_RAM_CACHE_ITEM_BYTES = 1_500_000; // 1.5MB cap per cached image in RAM
const MAX_IMAGE_BUFFER_BYTES = 8 * 1024 * 1024; // 8MB max for buffered image proxy
const MAX_STREAM_BYTES = 25 * 1024 * 1024; // 25MB max for video fallback stream
const MAX_EDGE_CACHE_STREAM_BYTES = 4 * 1024 * 1024; // 4MB max for Vercel CDN 200 stream caching
const CACHE_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const UPSTREAM_IMAGE_TIMEOUT_MS = 15_000;
const UPSTREAM_STREAM_TIMEOUT_MS = 30_000;

function resolveUpstreamReferer(rawUrl: string): string {
  try {
    const host = new URL(rawUrl).hostname.toLowerCase();
    if (host.includes("tiktokcdn")) return "https://www.tiktok.com/";
    if (host.includes("ytimg") || host.includes("ggpht")) {
      return "https://www.youtube.com/";
    }
  } catch {}
  return "https://www.instagram.com/";
}

export async function GET(request: NextRequest) {
  const rawUrl = request.nextUrl.searchParams.get("url");
  if (!rawUrl || !isAllowedMediaHost(rawUrl)) {
    return new NextResponse("Invalid or disallowed media URL", { status: 400 });
  }

  const rangeHeader = request.headers.get("range");
  const isLikelyVideo = isVideoMediaUrl(rawUrl);

  // Check server RAM cache first for images (instant <1ms response)
  if (!rangeHeader && !isLikelyVideo) {
    const cached = memoryImageCache.get(rawUrl);
    if (cached && cached.expiresAt > Date.now()) {
      return new NextResponse(new Uint8Array(cached.buffer), {
        status: 200,
        headers: {
          "Content-Type": cached.contentType,
          "Content-Length": String(cached.buffer.length),
          "Cross-Origin-Resource-Policy": "cross-origin",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control":
            "public, max-age=31536000, s-maxage=604800, stale-while-revalidate=86400, immutable",
          "CDN-Cache-Control":
            "public, s-maxage=604800, stale-while-revalidate=86400",
          "Vercel-CDN-Cache-Control":
            "public, s-maxage=604800, stale-while-revalidate=86400",
          "X-Proxy-Cache": "HIT",
        },
      });
    }
  }

  const controller = new AbortController();
  const timeoutMs = isLikelyVideo
    ? UPSTREAM_STREAM_TIMEOUT_MS
    : UPSTREAM_IMAGE_TIMEOUT_MS;
  const timeoutHandle = setTimeout(() => controller.abort(), timeoutMs);

  try {
    const fetchHeaders: Record<string, string> = {
      "User-Agent":
        "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
      Accept: "*/*",
      Referer: resolveUpstreamReferer(rawUrl),
    };

    if (rangeHeader) {
      fetchHeaders["Range"] = rangeHeader;
    }

    const response = await fetch(rawUrl, {
      headers: fetchHeaders,
      signal: controller.signal,
    });
    clearTimeout(timeoutHandle);

    if (!response.ok && response.status !== 206) {
      return new NextResponse("Failed to fetch upstream media", {
        status: response.status,
      });
    }

    const contentType =
      response.headers.get("content-type") ||
      (isLikelyVideo ? "video/mp4" : "image/jpeg");
    const isImageContent = contentType.toLowerCase().startsWith("image/");
    const contentLengthHeader = response.headers.get("content-length");
    const contentLengthNum = contentLengthHeader
      ? Number(contentLengthHeader)
      : NaN;

    // Guard upstream size before buffering or streaming through Serverless Function
    if (!Number.isNaN(contentLengthNum)) {
      if (!isLikelyVideo && isImageContent && contentLengthNum > MAX_IMAGE_BUFFER_BYTES) {
        await response.body?.cancel().catch(() => {});
        return new NextResponse("Image exceeds proxy size limit", { status: 413 });
      }
      if (contentLengthNum > MAX_STREAM_BYTES) {
        await response.body?.cancel().catch(() => {});
        return new NextResponse("Media exceeds 25MB proxy size limit", {
          status: 413,
        });
      }
    }

    // For genuine images (no Range header), buffer + cache in RAM if compact
    if (!rangeHeader && !isLikelyVideo && isImageContent) {
      const arrayBuffer = await response.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);

      if (buffer.length <= MAX_RAM_CACHE_ITEM_BYTES) {
        if (memoryImageCache.size >= MAX_CACHE_ENTRIES) {
          const oldestKeys = Array.from(memoryImageCache.keys()).slice(0, 10);
          for (const k of oldestKeys) memoryImageCache.delete(k);
        }

        memoryImageCache.set(rawUrl, {
          buffer,
          contentType,
          expiresAt: Date.now() + CACHE_TTL_MS,
        });
      }

      return new NextResponse(new Uint8Array(buffer), {
        status: 200,
        headers: {
          "Content-Type": contentType,
          "Content-Length": String(buffer.length),
          "Cross-Origin-Resource-Policy": "cross-origin",
          "Access-Control-Allow-Origin": "*",
          "Cache-Control":
            "public, max-age=31536000, s-maxage=604800, stale-while-revalidate=86400, immutable",
          "CDN-Cache-Control":
            "public, s-maxage=604800, stale-while-revalidate=86400",
          "Vercel-CDN-Cache-Control":
            "public, s-maxage=604800, stale-while-revalidate=86400",
          "X-Proxy-Cache": "MISS",
        },
      });
    }

    // Video / streaming fallback with Range support & Edge CDN cache for full <=4MB responses
    const contentRange = response.headers.get("content-range");
    const acceptRanges = response.headers.get("accept-ranges") || "bytes";
    const canEdgeCacheStream =
      response.status === 200 &&
      !rangeHeader &&
      !Number.isNaN(contentLengthNum) &&
      contentLengthNum > 0 &&
      contentLengthNum <= MAX_EDGE_CACHE_STREAM_BYTES;

    const responseHeaders: Record<string, string> = {
      "Content-Type": contentType,
      "Cross-Origin-Resource-Policy": "cross-origin",
      "Access-Control-Allow-Origin": "*",
      "Accept-Ranges": acceptRanges,
      "Cache-Control": canEdgeCacheStream
        ? "public, max-age=86400, s-maxage=86400, stale-while-revalidate=604800"
        : "public, max-age=3600",
    };

    if (canEdgeCacheStream) {
      responseHeaders["CDN-Cache-Control"] =
        "public, s-maxage=86400, stale-while-revalidate=604800";
      responseHeaders["Vercel-CDN-Cache-Control"] =
        "public, s-maxage=86400, stale-while-revalidate=604800";
    }

    if (contentLengthHeader) responseHeaders["Content-Length"] = contentLengthHeader;
    if (contentRange) responseHeaders["Content-Range"] = contentRange;

    return new NextResponse(response.body, {
      status: response.status,
      headers: responseHeaders,
    });
  } catch (error: unknown) {
    clearTimeout(timeoutHandle);
    if (
      typeof error === "object" &&
      error !== null &&
      "name" in error &&
      (error as { name?: unknown }).name === "AbortError"
    ) {
      return new NextResponse("Upstream media fetch timed out", { status: 504 });
    }
    console.error("Media proxy error:", error);
    return new NextResponse("Error proxying media", { status: 502 });
  }
}
