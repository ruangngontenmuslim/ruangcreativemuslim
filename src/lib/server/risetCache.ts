import { unstable_cache, revalidateTag } from "next/cache";

export type RisetPlatform = "instagram" | "facebook" | "tiktok" | "youtube";

export const RISET_SHARED_CACHE_TTL_SECONDS = 900; // 15 minutes cross-instance Data Cache
const MAX_CACHEABLE_BYTES = 1_800_000; // Stay safely under Next.js 2MB Data Cache item limit

export type RisetFetchOutcome<T> =
  | { ok: true; data: T }
  | { ok: false; status: number; body: Record<string, unknown> };

class SkipRisetCacheError<T> extends Error {
  public readonly outcome: RisetFetchOutcome<T>;
  constructor(outcome: RisetFetchOutcome<T>) {
    super("Skip Data Cache persistence for non-cacheable or oversized riset payload");
    this.outcome = outcome;
  }
}

export type SharedRisetResult<T> =
  | { ok: true; data: T; cached: boolean }
  | { ok: false; status: number; body: Record<string, unknown>; cached: false };

/**
 * Shared cross-instance Next.js Data Cache wrapper for Ruang Riset endpoints.
 * - Reuses scraped results across users and serverless instances for 15 minutes.
 * - Never persists 404/5xx errors, empty feeds, or >1.8MB payloads.
 * - Honors `forceRefresh` by invalidating the target tag and fetching live data.
 */
export async function withSharedRisetCache<T>(options: {
  platform: RisetPlatform;
  key: string;
  forceRefresh?: boolean;
  ttlSeconds?: number;
  isCacheable: (value: T) => boolean;
  fetcher: () => Promise<RisetFetchOutcome<T>>;
}): Promise<SharedRisetResult<T>> {
  const {
    platform,
    key,
    forceRefresh = false,
    ttlSeconds = RISET_SHARED_CACHE_TTL_SECONDS,
    isCacheable,
    fetcher,
  } = options;

  const normalizedKey = key.trim().toLowerCase().slice(0, 180);
  const tagName = `riset-${platform}-${normalizedKey}`;

  if (forceRefresh) {
    try {
      revalidateTag(tagName, { expire: 0 });
    } catch {}
    const live = await fetcher();
    return live.ok
      ? { ok: true, data: live.data, cached: false }
      : { ok: false, status: live.status, body: live.body, cached: false };
  }

  let ranLiveFetcher = false;
  const skippedOutcomeRef: { current: RisetFetchOutcome<T> | null } = {
    current: null,
  };

  const runCached = unstable_cache(
    async (platformArg: string, keyArg: string): Promise<T> => {
      void platformArg;
      void keyArg;
      ranLiveFetcher = true;
      const outcome = await fetcher();
      if (!outcome.ok || !isCacheable(outcome.data)) {
        skippedOutcomeRef.current = outcome;
        throw new SkipRisetCacheError<T>(outcome);
      }

      const payloadBytes = Buffer.byteLength(JSON.stringify(outcome.data), "utf8");
      if (payloadBytes > MAX_CACHEABLE_BYTES) {
        skippedOutcomeRef.current = outcome;
        throw new SkipRisetCacheError<T>(outcome);
      }

      return outcome.data;
    },
    ["riset-shared-v1", platform, normalizedKey],
    {
      revalidate: ttlSeconds,
      tags: ["riset-shared", `riset-${platform}`, tagName],
    }
  );

  try {
    const data = await runCached(platform, normalizedKey);
    return { ok: true, data, cached: !ranLiveFetcher };
  } catch (err) {
    const fallbackOutcome =
      err instanceof SkipRisetCacheError
        ? (err.outcome as RisetFetchOutcome<T>)
        : skippedOutcomeRef.current;

    if (fallbackOutcome) {
      return fallbackOutcome.ok
        ? { ok: true, data: fallbackOutcome.data, cached: false }
        : {
            ok: false,
            status: fallbackOutcome.status,
            body: fallbackOutcome.body,
            cached: false,
          };
    }
    if (err instanceof Error && err.message.includes("incrementalCache missing")) {
      const fallback = await fetcher();
      return fallback.ok
        ? { ok: true, data: fallback.data, cached: false }
        : { ok: false, status: fallback.status, body: fallback.body, cached: false };
    }
    throw err;
  }
}
