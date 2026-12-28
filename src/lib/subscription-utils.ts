import {
  INITIAL_PACKAGES,
  mergePricingConfig,
  PricingCategoryKey,
  BundledRoomsConfig,
} from "./pricing-packages";
import { isAdminEmail, isAdminUser, SUPER_ADMIN_EMAILS } from "./admin";

export const ADMIN_EMAIL = SUPER_ADMIN_EMAILS[0];

export interface ResolvedPackageMeta {
  id: string;
  name: string;
  category: PricingCategoryKey | "single_ebook";
  durationDays: number;
  periodLabel: string;
  image: string;
  bundledProductIds: string[];
  bundledRooms?: BundledRoomsConfig;
}

export function resolvePackageMeta(
  orderType: string,
  rawPricingConfig?: any
): ResolvedPackageMeta {
  const cleanType = (orderType || "").trim();

  if (
    cleanType === "EBOOK" ||
    cleanType === "LINK" ||
    cleanType === "VIDEO" ||
    cleanType === "VIDEO_COURSE" ||
    cleanType === "NOTION" ||
    cleanType === "TEMPLATE"
  ) {
    return {
      id: cleanType,
      name: "Produk Satuan",
      category: "single_ebook",
      durationDays: 0,
      periodLabel: "Selamanya",
      image: "/img_paket/paket_ebook.png",
      bundledProductIds: [],
    };
  }

  const merged = rawPricingConfig
    ? mergePricingConfig(rawPricingConfig)
    : null;
  const pkg =
    merged?.packages?.[cleanType] ||
    merged?.[cleanType] ||
    INITIAL_PACKAGES[cleanType];

  if (pkg) {
    const cat = pkg.category;
    const defaultDays =
      cat === "ebook"
        ? 0
        : cleanType.endsWith("_1Y")
        ? 365
        : cleanType.endsWith("_3M")
        ? 90
        : 30;
    const durationDays =
      typeof pkg.durationDays === "number" ? pkg.durationDays : defaultDays;

    const image =
      pkg.coverUrl ||
      (cat === "ebook"
        ? "/img_paket/paket_ebook.png"
        : cat === "tools"
        ? "/img_paket/paket_tools.png"
        : "/img_paket/paket_lengkap.png");

    return {
      id: cleanType,
      name: pkg.name || cleanType,
      category: cat,
      durationDays,
      periodLabel: pkg.periodLabel || (durationDays === 0 ? "Selamanya" : `${durationDays} Hari`),
      image,
      bundledProductIds: Array.isArray(pkg.bundledProductIds)
        ? pkg.bundledProductIds
        : [],
      bundledRooms: pkg.bundledRooms,
    };
  }

  // Fallback pattern detection for custom or legacy orderType keys
  const upper = cleanType.toUpperCase();
  let category: PricingCategoryKey = "tools";
  if (upper.includes("PLUS")) category = "plus";
  else if (upper.includes("RISET")) category = "riset";
  else if (upper.includes("THREADS")) category = "threads";
  else if (upper.includes("AUTO")) category = "automation";
  else if (upper.includes("TOOLS")) category = "tools";
  else if (upper.includes("BOOK")) category = "ebook";

  const durationDays =
    category === "ebook"
      ? 0
      : upper.endsWith("_1Y")
      ? 365
      : upper.endsWith("_3M")
      ? 90
      : 30;

  const fallbackNameMap: Record<string, string> = {
    PRO_BOOK: "Paket Ebook Starter",
    PRO_BOOK_PRO: "Paket Ebook Pro (PLR)",
    PRO_TOOLS: "Paket Tools 1 Bulan",
    PRO_TOOLS_3M: "Paket Tools 3 Bulan",
    PRO_TOOLS_1Y: "Paket Tools Tahunan",
    PRO_AUTOMATION: "Paket Auto 1 Bulan",
    PRO_AUTO_3M: "Paket Auto 3 Bulan",
    PRO_AUTO_1Y: "Paket Auto Tahunan",
    PRO_THREADS: "Paket Threads 1 Bulan",
    PRO_THREADS_3M: "Paket Threads 3 Bulan",
    PRO_THREADS_1Y: "Paket Threads Tahunan",
    PRO_RISET_1M: "Paket Riset 1 Bulan",
    PRO_RISET_3M: "Paket Riset 3 Bulan",
    PRO_RISET_1Y: "Paket Riset Tahunan",
    PRO_PLUS: "Paket Lengkap (Semua Akses)",
    PRO_PLUS_1Y: "Bundle Ultimate VIP (1 Tahun)",
    TOOLS: "Paket Tools",
  };

  const image =
    category === "ebook"
      ? "/img_paket/paket_ebook.png"
      : category === "tools"
      ? "/img_paket/paket_tools.png"
      : "/img_paket/paket_lengkap.png";

  return {
    id: cleanType,
    name: fallbackNameMap[cleanType] || `Paket ${cleanType.replace(/_/g, " ")}`,
    category,
    durationDays,
    periodLabel: durationDays === 0 ? "Selamanya" : `${durationDays} Hari`,
    image,
    bundledProductIds: [],
  };
}

export function isVoucherApplicable(
  voucher: {
    targetType?: string | null;
    targetId?: string | null;
    digitalProductId?: string | null;
    isActive?: boolean | null;
  },
  type: string,
  productId?: string | null,
  rawPricingConfig?: any
): boolean {
  if (!voucher || voucher.isActive === false) return false;

  const targetType = voucher.targetType || "DIGITAL_PRODUCT";

  // 1. ALL: Berlaku untuk semua paket dan produk digital
  if (targetType === "ALL") return true;

  // 2. CATEGORY: Berlaku untuk semua paket dalam kategori tertentu
  if (targetType === "CATEGORY") {
    if (type === "EBOOK" && voucher.targetId === "ebook") return true;
    const cleanType = (type || "").trim();
    if (!cleanType || cleanType === "EBOOK") return false;

    const meta = resolvePackageMeta(cleanType, rawPricingConfig);
    return meta?.category === voucher.targetId;
  }

  // 3. PACKAGE: Berlaku untuk paket tertentu (misal: PRO_TOOLS, PRO_AUTO_3M)
  if (targetType === "PACKAGE") {
    return (type || "").trim() === voucher.targetId;
  }

  // 4. DIGITAL_PRODUCT: Berlaku untuk e-book / produk digital spesifik
  if (targetType === "DIGITAL_PRODUCT") {
    return Boolean(
      (productId && productId === voucher.digitalProductId) ||
      (productId && productId === voucher.targetId)
    );
  }

  return false;
}

export function isBookPackageOrder(
  orderType?: string | null,
  rawPricingConfig?: any
): boolean {
  if (!orderType || orderType === "EBOOK") return false;
  const meta = resolvePackageMeta(orderType, rawPricingConfig);
  return meta.category === "ebook" || meta.category === "plus";
}

/**
 * Mengambil seluruh ID produk digital yang di-include ke dalam paket-paket
 * yang berhasil dibeli oleh user berdasarkan konfigurasi pricing terkini.
 * Memastikan bila admin menambahkan produk ke-7 ke Paket 99K di kemudian hari,
 * pembeli lama langsung otomatis memperoleh produk tersebut saat membuka aplikasi.
 */
export function resolveUserPackageBundledProductIds(
  userOrders: any[] = [],
  rawPricingConfig?: any
): string[] {
  const ids = new Set<string>();
  if (!Array.isArray(userOrders)) return [];
  for (const o of userOrders) {
    if (o?.status && o.status !== "SUCCESS") continue;
    if (
      o?.paymentMethod === "FREE_CLAIM" ||
      (o?.amount !== undefined &&
        Number(o.amount) <= 0 &&
        o.paymentMethod !== "ADMIN_GRANT" &&
        o.paymentMethod !== "PACKAGE_INCLUDED")
    ) {
      continue;
    }
    const meta = resolvePackageMeta(o?.orderType || "", rawPricingConfig);
    if (Array.isArray(meta.bundledProductIds)) {
      meta.bundledProductIds.forEach((pid) => {
        if (pid) ids.add(pid);
      });
    }
  }
  return Array.from(ids);
}

export function addDurationToExpiry(
  currentExpiry: Date | string | null | undefined,
  daysToAdd: number,
  now: Date = new Date()
): Date {
  const validDays = daysToAdd > 0 ? daysToAdd : 30;
  const parsedCurrent = currentExpiry ? new Date(currentExpiry) : null;
  const baseDate =
    parsedCurrent && !isNaN(parsedCurrent.getTime()) && parsedCurrent > now
      ? new Date(parsedCurrent.getTime())
      : new Date(now.getTime());

  baseDate.setDate(baseDate.getDate() + validDays);
  return baseDate;
}

export function calculateSubscriptionFulfillment(params: {
  orderType: string;
  currentUser: {
    role?: string | null;
    hasProBook?: boolean | null;
    proToolsExpiredAt?: Date | string | null;
    proAutomationExpiredAt?: Date | string | null;
    proThreadsExpiredAt?: Date | string | null;
    proRisetExpiredAt?: Date | string | null;
    automationAgentLimit?: number | null;
    threadsAgentLimit?: number | null;
  } | null;
  rawPricingConfig?: any;
  isAddingAgentSlot?: boolean;
  isAddingThreadsSlot?: boolean;
}) {
  const { orderType, currentUser, rawPricingConfig, isAddingAgentSlot, isAddingThreadsSlot } = params;
  const meta = resolvePackageMeta(orderType, rawPricingConfig);
  const now = new Date();
  const days = meta.durationDays > 0 ? meta.durationDays : 30;

  const updateData: Record<string, any> = {
    role: currentUser?.role === "ADMIN" ? "ADMIN" : "PRO",
  };

  if (meta.category === "ebook") {
    updateData.hasProBook = true;
  } else if (meta.category === "tools") {
    updateData.proToolsExpiredAt = addDurationToExpiry(
      currentUser?.proToolsExpiredAt,
      days,
      now
    );
  } else if (meta.category === "automation") {
    updateData.proAutomationExpiredAt = addDurationToExpiry(
      currentUser?.proAutomationExpiredAt,
      days,
      now
    );
    // Tambah slot agen jika user membeli paket saat semua slot aktif sudah terisi penuh
    const currentLimit = Math.max(1, currentUser?.automationAgentLimit || 1);
    updateData.automationAgentLimit = isAddingAgentSlot ? currentLimit + 1 : currentLimit;
  } else if (meta.category === "threads") {
    updateData.proThreadsExpiredAt = addDurationToExpiry(
      currentUser?.proThreadsExpiredAt,
      days,
      now
    );
    const currentThreadsLimit = Math.max(1, currentUser?.threadsAgentLimit || 1);
    updateData.threadsAgentLimit = isAddingThreadsSlot ? currentThreadsLimit + 1 : currentThreadsLimit;
  } else if (meta.category === "riset") {
    updateData.proRisetExpiredAt = addDurationToExpiry(
      currentUser?.proRisetExpiredAt,
      days,
      now
    );
  } else if (meta.category === "plus") {
    updateData.hasProBook = true;
    updateData.proToolsExpiredAt = addDurationToExpiry(
      currentUser?.proToolsExpiredAt,
      days,
      now
    );
    updateData.proAutomationExpiredAt = addDurationToExpiry(
      currentUser?.proAutomationExpiredAt,
      days,
      now
    );
    updateData.proRisetExpiredAt = addDurationToExpiry(
      currentUser?.proRisetExpiredAt,
      days,
      now
    );
  }

  // Cross-room bundling fulfillment (misal paket E-Book atau Tools meng-include akses ruang lain)
  if (meta.bundledRooms) {
    if (meta.bundledRooms.toolsDays && meta.bundledRooms.toolsDays > 0) {
      updateData.proToolsExpiredAt = addDurationToExpiry(
        updateData.proToolsExpiredAt || currentUser?.proToolsExpiredAt,
        meta.bundledRooms.toolsDays,
        now
      );
    }
    if (meta.bundledRooms.risetDays && meta.bundledRooms.risetDays > 0) {
      updateData.proRisetExpiredAt = addDurationToExpiry(
        updateData.proRisetExpiredAt || currentUser?.proRisetExpiredAt,
        meta.bundledRooms.risetDays,
        now
      );
    }
    if (meta.bundledRooms.automationDays && meta.bundledRooms.automationDays > 0) {
      updateData.proAutomationExpiredAt = addDurationToExpiry(
        updateData.proAutomationExpiredAt || currentUser?.proAutomationExpiredAt,
        meta.bundledRooms.automationDays,
        now
      );
    }
    if (meta.bundledRooms.threadsDays && meta.bundledRooms.threadsDays > 0) {
      updateData.proThreadsExpiredAt = addDurationToExpiry(
        updateData.proThreadsExpiredAt || currentUser?.proThreadsExpiredAt,
        meta.bundledRooms.threadsDays,
        now
      );
    }
  }

  return {
    meta,
    updateData,
  };
}

export interface UserSubscriptionStatus {
  isAdmin: boolean;
  hasBook: boolean;
  hasTools: boolean;
  hasAutomation: boolean;
  hasAutomationTrial?: boolean;
  hasThreads: boolean;
  hasThreadsTrial?: boolean;
  hasRiset: boolean;
  activePillarsCount: number;
  isPro: boolean;
  isFullyPro: boolean;
  badgeName:
    | "ADMIN"
    | "PRO PLUS"
    | "PRO AUTO"
    | "PRO THREADS"
    | "PRO RISET"
    | "PRO TOOLS"
    | "PRO BOOK"
    | "FREE";
  proToolsExpiredAt: string | null;
  proAutomationExpiredAt: string | null;
  proThreadsExpiredAt: string | null;
  proRisetExpiredAt: string | null;
}

export function computeUserSubscriptionStatus(
  dbUser: any,
  userOrders: any[] = [],
  rawPricingConfig?: any
): UserSubscriptionStatus {
  const now = new Date();
  const isAdmin = isAdminUser(dbUser);
  const isRevoked = dbUser?.role === "FREE";

  if (isRevoked && !isAdmin) {
    return {
      isAdmin: false,
      hasBook: false,
      hasTools: false,
      hasAutomation: false,
      hasAutomationTrial: false,
      hasThreads: false,
      hasThreadsTrial: false,
      hasRiset: false,
      activePillarsCount: 0,
      isPro: false,
      isFullyPro: false,
      badgeName: "FREE",
      proToolsExpiredAt: null,
      proAutomationExpiredAt: null,
      proThreadsExpiredAt: null,
      proRisetExpiredAt: null,
    };
  }

  let effectiveToolsExpiry: Date | null = dbUser?.proToolsExpiredAt
    ? new Date(dbUser.proToolsExpiredAt)
    : null;
  let effectiveAutoExpiry: Date | null = dbUser?.proAutomationExpiredAt
    ? new Date(dbUser.proAutomationExpiredAt)
    : null;
  let effectiveThreadsExpiry: Date | null = dbUser?.proThreadsExpiredAt
    ? new Date(dbUser.proThreadsExpiredAt)
    : null;
  let effectiveRisetExpiry: Date | null = dbUser?.proRisetExpiredAt
    ? new Date(dbUser.proRisetExpiredAt)
    : null;

  let hasPaidToolsOrder = false;
  let hasPaidAutoOrder = false;
  let hasPaidThreadsOrder = false;
  let hasPaidRisetOrder = false;
  let hasPaidBookOrder = false;

  const isPaidOrder = (o: any) =>
    Boolean(
      o &&
      (!o.status || o.status === "SUCCESS") &&
      o.paymentMethod !== "FREE_CLAIM" &&
      (Number(o.amount) > 0 || o.paymentMethod === "ADMIN_GRANT" || o.paymentMethod === "PACKAGE_INCLUDED")
    );

  if (Array.isArray(userOrders)) {
    for (const o of userOrders) {
      if (o?.status && o.status !== "SUCCESS") continue;
      if (!isPaidOrder(o)) continue;

      const meta = resolvePackageMeta(o?.orderType || "", rawPricingConfig);
      const orderDate = o?.createdAt ? new Date(o.createdAt) : now;

      if (meta.category === "tools" || meta.category === "plus") hasPaidToolsOrder = true;
      if (meta.category === "automation" || meta.category === "plus") hasPaidAutoOrder = true;
      if (meta.category === "threads") hasPaidThreadsOrder = true;
      if (meta.category === "riset" || meta.category === "plus") hasPaidRisetOrder = true;
      if (meta.category === "ebook" || isBookPackageOrder(o?.orderType, rawPricingConfig)) hasPaidBookOrder = true;

      // Track cross-room dynamic bundle eligibility
      if (meta.bundledRooms) {
        if (meta.bundledRooms.toolsDays && meta.bundledRooms.toolsDays > 0) hasPaidToolsOrder = true;
        if (meta.bundledRooms.risetDays && meta.bundledRooms.risetDays > 0) hasPaidRisetOrder = true;
        if (meta.bundledRooms.automationDays && meta.bundledRooms.automationDays > 0) hasPaidAutoOrder = true;
        if (meta.bundledRooms.threadsDays && meta.bundledRooms.threadsDays > 0) hasPaidThreadsOrder = true;
      }

      // Backward-compatible fallback for Riset orders purchased before proRisetExpiredAt column existed
      // HANYA dijalankan jika kolom proRisetExpiredAt di database masih null
      if (
        !dbUser?.proRisetExpiredAt &&
        (meta.category === "riset" || meta.category === "plus") &&
        o?.createdAt
      ) {
        const exp = addDurationToExpiry(
          null,
          meta.durationDays || 30,
          orderDate
        );
        if (!effectiveRisetExpiry || exp > effectiveRisetExpiry) {
          effectiveRisetExpiry = exp;
        }
      }
    }
  }

  // Hak akses Pro aktif yang sah (Automation & Threads strictly require paid/grant order; trial does not grant Pro)
  const isEligibleTools = isAdmin || hasPaidToolsOrder || dbUser?.role === "PRO";
  const isEligibleAuto = isAdmin || hasPaidAutoOrder;
  const isEligibleThreads = isAdmin || hasPaidThreadsOrder;
  const isEligibleRiset = isAdmin || hasPaidRisetOrder || dbUser?.role === "PRO";
  const isEligibleBook = isAdmin || hasPaidBookOrder || Boolean(dbUser?.hasProBook && (dbUser?.role === "PRO" || isAdmin));

  const hasTools = Boolean(isAdmin || (isEligibleTools && effectiveToolsExpiry && effectiveToolsExpiry > now));
  const hasAutomation = Boolean(isAdmin || (isEligibleAuto && effectiveAutoExpiry && effectiveAutoExpiry > now));
  const hasAutomationTrial = Boolean(!isAdmin && !hasAutomation && effectiveAutoExpiry && effectiveAutoExpiry > now);
  const hasThreads = Boolean(isAdmin || (isEligibleThreads && effectiveThreadsExpiry && effectiveThreadsExpiry > now));
  const hasThreadsTrial = Boolean(!isAdmin && !hasThreads && effectiveThreadsExpiry && effectiveThreadsExpiry > now);
  const hasRiset = Boolean(isAdmin || (isEligibleRiset && effectiveRisetExpiry && effectiveRisetExpiry > now));
  const hasBook = Boolean(isAdmin || isEligibleBook);

  const activePillarsCount = [
    hasBook,
    hasTools,
    hasAutomation,
    hasThreads,
    hasRiset,
  ].filter(Boolean).length;

  const isPro = isAdmin || activePillarsCount > 0;
  const isFullyPro =
    isAdmin || (hasBook && hasTools && hasAutomation && hasThreads && hasRiset);

  let badgeName: UserSubscriptionStatus["badgeName"] = "FREE";
  if (isAdmin) {
    badgeName = "ADMIN";
  } else if (activePillarsCount >= 2) {
    badgeName = "PRO PLUS";
  } else if (hasAutomation && hasThreads) {
    badgeName = "PRO PLUS";
  } else if (hasAutomation) {
    badgeName = "PRO AUTO";
  } else if (hasThreads) {
    badgeName = "PRO THREADS";
  } else if (hasRiset) {
    badgeName = "PRO RISET";
  } else if (hasTools) {
    badgeName = "PRO TOOLS";
  } else if (hasBook) {
    badgeName = "PRO BOOK";
  }

  return {
    isAdmin,
    hasBook,
    hasTools,
    hasAutomation,
    hasAutomationTrial,
    hasThreads,
    hasThreadsTrial,
    hasRiset,
    activePillarsCount,
    isPro,
    isFullyPro,
    badgeName,
    proToolsExpiredAt: effectiveToolsExpiry
      ? effectiveToolsExpiry.toISOString()
      : null,
    proAutomationExpiredAt: effectiveAutoExpiry
      ? effectiveAutoExpiry.toISOString()
      : null,
    proThreadsExpiredAt: effectiveThreadsExpiry
      ? effectiveThreadsExpiry.toISOString()
      : null,
    proRisetExpiredAt: effectiveRisetExpiry
      ? effectiveRisetExpiry.toISOString()
      : null,
  };
}
