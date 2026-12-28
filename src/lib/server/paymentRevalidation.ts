import { revalidatePath, revalidateTag, updateTag } from "next/cache";

const USER_PURCHASE_IMMEDIATE_TAGS = [
  "user-ownership",
  "user-orders",
  "user-session",
] as const;

const STATS_STALE_TAGS = [
  "admin-dashboard-stats",
  "global-stats",
] as const;

function resolveAffectedPaths(orderType?: string | null): string[] {
  const normalized = (orderType || "").toUpperCase();
  if (!normalized) {
    return ["/ruang-belajar", "/ruang-ngonten", "/ruang-riset", "/ruang-automation"];
  }
  if (normalized === "EBOOK") {
    return ["/ruang-belajar"];
  }
  if (normalized.includes("RISET")) {
    return ["/ruang-riset", "/ruang-belajar"];
  }
  if (normalized.includes("AUTO") || normalized.includes("THREADS")) {
    return ["/ruang-automation", "/ruang-belajar"];
  }
  // Package purchases (PRO_BOOK, TOOLS, PLUS, PRO_SUBSCRIPTION) may unlock multiple rooms or bundled e-books
  return ["/ruang-belajar", "/ruang-ngonten", "/ruang-riset", "/ruang-automation"];
}

/**
 * Selectively invalidate only user access, stats, and room caches impacted by an order,
 * preserving global catalog (`ebook-catalog`) and unrelated pages.
 */
export function invalidatePaymentCaches(options: {
  source: "action" | "route";
  status: string;
  orderType?: string | null;
}) {
  const isSuccess = options.status === "SUCCESS";

  if (isSuccess) {
    for (const tag of USER_PURCHASE_IMMEDIATE_TAGS) {
      if (options.source === "action") {
        try {
          updateTag(tag);
          continue;
        } catch {}
      }
      try {
        revalidateTag(tag, { expire: 0 });
      } catch {}
    }

    for (const tag of STATS_STALE_TAGS) {
      try {
        revalidateTag(tag, "max");
      } catch {}
    }

    for (const routePath of resolveAffectedPaths(options.orderType)) {
      try {
        revalidatePath(routePath);
      } catch {}
    }
    return;
  }

  for (const tag of ["admin-dashboard-stats", "user-orders"] as const) {
    try {
      revalidateTag(tag, "max");
    } catch {}
  }
}
