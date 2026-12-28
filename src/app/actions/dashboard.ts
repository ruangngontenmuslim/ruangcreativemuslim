"use server";
import { auth } from "@/auth";
import prisma from "@/lib/prisma";
import { unstable_cache, revalidatePath, revalidateTag } from "next/cache";
import { attachLightweightCovers } from "@/lib/ebook-covers";
import nodemailer from "nodemailer";
import {
  addDurationToExpiry,
  computeUserSubscriptionStatus,
  resolvePackageMeta,
} from "@/lib/subscription-utils";
import { isAdminEmail } from "@/lib/admin";

async function populateOrderAddons(orders: any[]) {
  if (!orders || orders.length === 0) return orders;
  const allAddonIds = Array.from(new Set(orders.flatMap((o: any) => o.addonIds || []))).filter(Boolean) as string[];
  const mainProductIds = Array.from(new Set(orders.map((o: any) => o.product?.id).filter(Boolean))) as string[];
  const combinedIds = Array.from(new Set([...allAddonIds, ...mainProductIds]));

  // Retrieve follow-up sending history
  const historySetting = await prisma.appSetting.findUnique({
    where: { key: "FOLLOWUP_HISTORY" }
  }).catch(() => null);
  let historyMap: Record<string, any[]> = {};
  if (historySetting?.value) {
    try {
      historyMap = JSON.parse(historySetting.value);
    } catch (e) {
      historyMap = {};
    }
  }

  if (combinedIds.length === 0) {
    return orders.map((o: any) => ({
      ...o,
      addons: [],
      followUpHistory: historyMap[o.id] || []
    }));
  }

  const rawAddonProducts = await prisma.digitalProduct.findMany({
    where: { id: { in: combinedIds } },
    select: { id: true, title: true, price: true, updatedAt: true }
  }).catch(() => []);
  const addonProducts = await attachLightweightCovers(rawAddonProducts, false);

  const addonMap = new Map(addonProducts.map((p: any) => [p.id, p]));

  return orders.map((o: any) => ({
    ...o,
    product: o.product ? { ...o.product, coverUrl: (addonMap.get(o.product.id) as any)?.coverUrl || null } : null,
    addons: (o.addonIds || []).map((id: string) => addonMap.get(id)).filter(Boolean),
    followUpHistory: historyMap[o.id] || []
  }));
}

async function calculateDashboardStats() {
  const now = new Date();
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(now.getDate() - 30);
  const sixtyDaysAgo = new Date();
  sixtyDaysAgo.setDate(now.getDate() - 60);

  // Run all queries concurrently in a single parallel roundtrip
  const [
    totalUsers,
    totalProducts,
    activeProUsersCount,
    analyticsGroup,
    successfulOrders,
    topProducts,
    fullOrders,
    salesLast30,
    salesPrev30,
    viewsLast30,
    viewsPrev30,
    ordersLast30,
    analyticsLast30,
    pricingSetting,
    activeBelajarCount,
    activeNgontenCount,
    activeAutomationCount,
    activeThreadsCount,
    activeRisetCount,
  ] = await Promise.all([
    prisma.user.count().catch(() => 0),
    prisma.digitalProduct.count().catch(() => 0),
    prisma.user
      .count({
        where: {
          role: { not: "FREE" },
          OR: [
            { role: "ADMIN" },
            { hasProBook: true },
            { proToolsExpiredAt: { gt: now } },
            { proRisetExpiredAt: { gt: now } },
            { proThreadsExpiredAt: { gt: now } },
            {
              AND: [
                { proAutomationExpiredAt: { gt: now } },
                {
                  orders: {
                    some: {
                      status: "SUCCESS",
                      paymentMethod: { not: "FREE_CLAIM" },
                      orderType: {
                        in: [
                          "PRO_AUTOMATION",
                          "PRO_AUTO_3M",
                          "PRO_AUTO_1Y",
                          "PRO_THREADS",
                          "PRO_THREADS_3M",
                          "PRO_THREADS_1Y",
                          "PRO_PLUS",
                          "PRO_PLUS_1Y",
                        ],
                      },
                    },
                  },
                },
              ],
            },
            {
              orders: {
                some: {
                  status: "SUCCESS",
                  paymentMethod: { not: "FREE_CLAIM" },
                  orderType: {
                    in: [
                      "PRO_BOOK",
                      "PRO_BOOK_PRO",
                      "PRO_PLUS",
                      "PRO_PLUS_1Y",
                    ],
                  },
                },
              },
            },
          ],
        },
      })
      .catch(() => 0),
    prisma.productAnalytics.groupBy({ by: ['digitalProductId'], _sum: { views: true, clicks: true } }).catch(() => []),
    prisma.order.aggregate({
      _sum: { amount: true },
      _count: { id: true },
      where: {
        status: 'SUCCESS',
        paymentMethod: { not: 'FREE_CLAIM' },
        amount: { gt: 0 }
      }
    }).catch(() => ({ _sum: { amount: 0 }, _count: { id: 0 } })),
    
    prisma.order.groupBy({
      by: ['digitalProductId', 'orderType'],
      _sum: { amount: true },
      _count: { id: true },
      where: {
        status: 'SUCCESS',
        paymentMethod: { not: 'FREE_CLAIM' },
        amount: { gt: 0 }
      },
      orderBy: [
        { _sum: { amount: 'desc' } },
        { _count: { id: 'desc' } }
      ],
      take: 100
    }).catch(() => []),

    prisma.order.findMany({
      take: 50,
      include: {
        user: { select: { name: true, email: true, phone: true } },
        product: { select: { id: true, title: true, price: true, isProOnly: true } }
      },
      orderBy: { createdAt: 'desc' }
    }).catch(() => []),

    prisma.order.aggregate({
      _sum: { amount: true },
      where: { status: 'SUCCESS', createdAt: { gte: thirtyDaysAgo } }
    }).catch(() => ({ _sum: { amount: 0 } })),
    
    prisma.order.aggregate({
      _sum: { amount: true },
      where: { status: 'SUCCESS', createdAt: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } }
    }).catch(() => ({ _sum: { amount: 0 } })),
    
    prisma.productAnalytics.aggregate({
      _sum: { views: true, clicks: true },
      where: { date: { gte: thirtyDaysAgo } }
    }).catch(() => ({ _sum: { views: 0, clicks: 0 } })),
    
    prisma.productAnalytics.aggregate({
      _sum: { views: true, clicks: true },
      where: { date: { gte: sixtyDaysAgo, lt: thirtyDaysAgo } }
    }).catch(() => ({ _sum: { views: 0, clicks: 0 } })),
    
    prisma.order.findMany({
      where: { status: 'SUCCESS', createdAt: { gte: sixtyDaysAgo } },
      select: { createdAt: true, amount: true }
    }).catch(() => []),
    
    prisma.productAnalytics.findMany({
      where: { date: { gte: sixtyDaysAgo } },
      select: { date: true, views: true, clicks: true }
    }).catch(() => []),

    prisma.appSetting
      .findUnique({ where: { key: "PRICING_PACKAGES" } })
      .catch(() => null),

    prisma.user
      .count({
        where: {
          role: { not: "FREE" },
          OR: [
            { role: "ADMIN" },
            { hasProBook: true },
            {
              orders: {
                some: {
                  status: "SUCCESS",
                  paymentMethod: { not: "FREE_CLAIM" },
                  orderType: {
                    in: ["PRO_BOOK", "PRO_BOOK_PRO", "PRO_PLUS", "PRO_PLUS_1Y"],
                  },
                },
              },
            },
          ],
        },
      })
      .catch(() => 0),

    prisma.user
      .count({
        where: {
          role: { not: "FREE" },
          OR: [
            { role: "ADMIN" },
            { proToolsExpiredAt: { gt: now } },
            {
              orders: {
                some: {
                  status: "SUCCESS",
                  paymentMethod: { not: "FREE_CLAIM" },
                  orderType: { in: ["PRO_TOOLS", "PRO_PLUS", "PRO_PLUS_1Y"] },
                },
              },
            },
          ],
        },
      })
      .catch(() => 0),

    prisma.user
      .count({
        where: {
          role: { not: "FREE" },
          OR: [
            { role: "ADMIN" },
            {
              AND: [
                { proAutomationExpiredAt: { gt: now } },
                {
                  orders: {
                    some: {
                      status: "SUCCESS",
                      paymentMethod: { not: "FREE_CLAIM" },
                      orderType: { in: ["PRO_AUTOMATION", "PRO_AUTO_3M", "PRO_AUTO_1Y", "PRO_PLUS", "PRO_PLUS_1Y"] },
                    },
                  },
                },
              ],
            },
          ],
        },
      })
      .catch(() => 0),

    prisma.user
      .count({
        where: {
          role: { not: "FREE" },
          OR: [
            { role: "ADMIN" },
            {
              AND: [
                { proThreadsExpiredAt: { gt: now } },
                {
                  orders: {
                    some: {
                      status: "SUCCESS",
                      paymentMethod: { not: "FREE_CLAIM" },
                      orderType: { in: ["PRO_THREADS", "PRO_THREADS_3M", "PRO_THREADS_1Y"] },
                    },
                  },
                },
              ],
            },
          ],
        },
      })
      .catch(() => 0),

    prisma.user
      .count({
        where: {
          role: { not: "FREE" },
          OR: [
            { role: "ADMIN" },
            { proRisetExpiredAt: { gt: now } },
            {
              orders: {
                some: {
                  status: "SUCCESS",
                  paymentMethod: { not: "FREE_CLAIM" },
                  orderType: { in: ["PRO_RISET", "PRO_PLUS", "PRO_PLUS_1Y"] },
                },
              },
            },
          ],
        },
      })
      .catch(() => 0),
  ]);

  let rawPricingConfig: any = null;
  if (pricingSetting?.value) {
    try {
      rawPricingConfig = JSON.parse(pricingSetting.value);
    } catch {}
  }

  const totalUsersPro = activeProUsersCount;
  const totalUsersFree = Math.max(0, totalUsers - totalUsersPro);
  const totalSubscribers = activeProUsersCount;

  let totalViews = 0;
  let totalClicks = 0;
  let productAnalyticsMap: Record<string, { views: number, clicks: number }> = {};

  analyticsGroup.forEach(a => {
    totalViews += (a._sum.views || 0);
    totalClicks += (a._sum.clicks || 0);
    productAnalyticsMap[a.digitalProductId] = {
      views: a._sum.views || 0,
      clicks: a._sum.clicks || 0
    };
  });

  const lifetimeSalesIDR = successfulOrders._sum?.amount || 0;
  const lifetimeOrders = successfulOrders._count?.id || 0;

  const productIds = topProducts.map(p => p.digitalProductId).filter(Boolean) as string[];
  const rawProducts = await prisma.digitalProduct.findMany({
    where: { id: { in: productIds } },
    select: { id: true, title: true, slug: true, updatedAt: true }
  }).catch(() => []);
  const products = await attachLightweightCovers(rawProducts, false);

  // -- CALCULATIONS --
  const val30 = salesLast30._sum.amount || 0;
  const valPrev30 = salesPrev30._sum.amount || 0;
  const salesGrowth = valPrev30 === 0 ? (val30 > 0 ? 100 : 0) : (((val30 - valPrev30) / valPrev30) * 100);

  const valVC30 = (viewsLast30._sum.views || 0) + (viewsLast30._sum.clicks || 0);
  const valVCPrev30 = (viewsPrev30._sum.views || 0) + (viewsPrev30._sum.clicks || 0);
  const viewsGrowth = valVCPrev30 === 0 ? (valVC30 > 0 ? 100 : 0) : (((valVC30 - valVCPrev30) / valVCPrev30) * 100);

  const salesChartMap: Record<string, number> = {};
  const salesCountMap: Record<string, number> = {};
  ordersLast30.forEach(o => {
    const dateStr = o.createdAt.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    salesChartMap[dateStr] = (salesChartMap[dateStr] || 0) + o.amount;
    salesCountMap[dateStr] = (salesCountMap[dateStr] || 0) + 1;
  });

  const viewsChartMap: Record<string, {views: number, clicks: number}> = {};
  analyticsLast30.forEach(a => {
    const dateStr = a.date.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    if (!viewsChartMap[dateStr]) viewsChartMap[dateStr] = {views: 0, clicks: 0};
    viewsChartMap[dateStr].views += a.views;
    viewsChartMap[dateStr].clicks += a.clicks;
  });

  let salesChartData: any[] = [];
  let viewsChartData: any[] = [];
  for (let i = 59; i >= 0; i--) {
    const d = new Date();
    d.setDate(d.getDate() - i);
    const dateStr = d.toLocaleDateString('en-US', { month: 'short', day: '2-digit' });
    salesChartData.push({
      date: dateStr,
      sales: salesChartMap[dateStr] || 0,
      count: salesCountMap[dateStr] || 0,
      rawDate: d.toISOString(),
    });
    viewsChartData.push({
      date: dateStr,
      views: viewsChartMap[dateStr]?.views || 0,
      clicks: viewsChartMap[dateStr]?.clicks || 0,
      rawDate: d.toISOString(),
    });
  }


  const getProductImage = (p: any, productDef: any) => {
    if (productDef?.coverUrl) return productDef.coverUrl;
    const meta = resolvePackageMeta(p.orderType || "", rawPricingConfig);
    return meta.image || "/img_paket/paket_ebook.png";
  };

  const getProductTitle = (p: any, productDef: any) => {
    if (productDef?.title) return productDef.title;
    const meta = resolvePackageMeta(p.orderType || "", rawPricingConfig);
    return meta.name;
  };

  const realProductSales = topProducts.map(p => {
    const productDef = products.find(prod => prod.id === p.digitalProductId);
    const analytics = p.digitalProductId ? productAnalyticsMap[p.digitalProductId] : null; const finalAnalytics = analytics || { views: 0, clicks: 0 };
    const views = finalAnalytics.views;
    const sold = p._count.id;
    const conversion = views > 0 ? ((sold / views) * 100) : 0;

    return {
      id: p.digitalProductId || p.orderType,
      title: getProductTitle(p, productDef),
      views: views,

      sold: sold,
      amount: p._sum.amount || 0,
      conversion: parseFloat(conversion.toFixed(1)), 
      image: getProductImage(p, productDef),
      slug: productDef?.slug || null,
      orderType: p.orderType
    };
  });

  const [enrichedFullOrders, initialUsersData] = await Promise.all([
    populateOrderAddons(fullOrders),
    getCachedAllDashboardUsers().catch(() => ({
      users: [],
      total: 0,
    })),
  ]);

  return {
    totalUsers,
    totalUsersFree, 
    totalUsersPro,
    totalSubscribers,
    earningsIDR: lifetimeSalesIDR,
    lifetimeSalesIDR: lifetimeSalesIDR,
    lifetimeOrders: lifetimeOrders,
    totalDigitalProducts: totalProducts,
    totalViews,
    totalClicks,
    realProductSales: JSON.parse(JSON.stringify(realProductSales)),
    fullOrders: JSON.parse(JSON.stringify(enrichedFullOrders)),
    initialUsersData: JSON.parse(JSON.stringify(initialUsersData)),
    salesGrowth: parseFloat(salesGrowth.toFixed(2)),
    viewsGrowth: parseFloat(viewsGrowth.toFixed(2)),
    salesChartData,
    viewsChartData,
    pricingConfig: rawPricingConfig,
    pillarStats: {
      belajar: activeBelajarCount,
      ngonten: activeNgontenCount,
      automation: activeAutomationCount,
      threads: activeThreadsCount,
      riset: activeRisetCount,
    },
  };
}

const getCachedDashboardStats = unstable_cache(
  calculateDashboardStats,
  ['admin-dashboard-stats'],
  { revalidate: 3600, tags: ['admin-dashboard-stats'] }
);

export async function revalidateDashboardAction() {
  const session = await auth();
  if (!session?.user?.id || !isAdminEmail(session?.user?.email)) {
    return { success: false, message: "Unauthorized" };
  }
  
  const tags = [
    "admin-dashboard-stats",
    "admin-users-list",
    "global-stats",
    "user-session",
    "user-ownership",
    "user-orders",
    "user-usages",
    "ebook-catalog",
    "pricing-packages",
    "admin-config",
    "blueprint",
    "features",
    "niche-references"
  ];

  for (const tag of tags) {
    try {
      (revalidateTag as any)(tag, "default");
    } catch {
      try {
        (revalidateTag as any)(tag);
      } catch {}
    }
  }

  try {
    revalidatePath("/", "layout");
  } catch (err) {
    console.error("revalidatePath layout error:", err);
  }

  return { success: true };
}

export async function getDashboardDataAction(forceFresh = false) {
  const session = await auth();
  if (!session?.user?.id) return null;
  const isAdmin = isAdminEmail(session?.user?.email);
  if (!isAdmin) return null;

  if (forceFresh) {
    return calculateDashboardStats();
  }
  return getCachedDashboardStats();
}

export async function getDashboardOrdersAction(page = 1, limit = 20, search = '', status = 'all') {
  const session = await auth();
  if (!session?.user?.id || !isAdminEmail(session?.user?.email)) return { orders: [], total: 0 };

  const where: any = {};
  if (status !== 'all') {
    where.status = status;
  }
  if (search) {
    where.OR = [
      { user: { name: { contains: search, mode: 'insensitive' } } },
      { user: { email: { contains: search, mode: 'insensitive' } } },
      { id: { contains: search, mode: 'insensitive' } }
    ];
  }

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      take: limit,
      skip: (page - 1) * limit,
      include: {
        user: { select: { name: true, email: true, phone: true } },
        product: { select: { id: true, title: true, price: true, isProOnly: true } }
      },
      orderBy: { createdAt: 'desc' }
    }).catch(() => []),
    prisma.order.count({ where }).catch(() => 0)
  ]);

  const enrichedOrders = await populateOrderAddons(orders);

  return { orders: JSON.parse(JSON.stringify(enrichedOrders)), total };
}

export async function getAudienceInsightsAction() {
  const session = await auth();
  if (!session?.user?.id || !isAdminEmail(session?.user?.email)) return null;

  try {
    const users = await prisma.user.findMany({
      where: { onboardingCompleted: true },
      select: { preferences: true }
    });

    const aggregate = {
      niche: {} as Record<string, number>,
      struggle: {} as Record<string, number>,
      platform: {} as Record<string, number>,
      goal: {} as Record<string, number>,
      total: users.length
    };

    users.forEach(u => {
      if (u.preferences && typeof u.preferences === 'object') {
        const p = u.preferences as any;
        if (p.niche) aggregate.niche[p.niche] = (aggregate.niche[p.niche] || 0) + 1;
        if (p.struggle) aggregate.struggle[p.struggle] = (aggregate.struggle[p.struggle] || 0) + 1;
        if (p.platform) aggregate.platform[p.platform] = (aggregate.platform[p.platform] || 0) + 1;
        if (p.goal) aggregate.goal[p.goal] = (aggregate.goal[p.goal] || 0) + 1;
      }
    });

    return aggregate;
  } catch (error) {
    console.error("Error fetching audience insights:", error);
    return null;
  }
}

async function fetchAllDashboardUsersData() {
  const [rawUsers, pricingSetting] = await Promise.all([
    prisma.user
      .findMany({
        select: {
          id: true,
          name: true,
          email: true,
          phone: true,
          image: true,
          role: true,
          hasProBook: true,
          proToolsExpiredAt: true,
          proAutomationExpiredAt: true,
          proThreadsExpiredAt: true,
          proRisetExpiredAt: true,
          orders: {
            take: 10,
            select: {
              id: true,
              orderType: true,
              status: true,
              amount: true,
              paymentMethod: true,
              createdAt: true,
              product: {
                select: {
                  id: true,
                  title: true,
                },
              },
            },
            orderBy: { createdAt: "desc" },
          },
          _count: {
            select: {
              orders: true,
              usages: true,
              ownedProducts: true,
            },
          },
        },
        orderBy: { id: "desc" },
      })
      .catch(() => []),
    prisma.appSetting
      .findUnique({ where: { key: "PRICING_PACKAGES" } })
      .catch(() => null),
  ]);

  let rawPricingConfig: any = null;
  if (pricingSetting?.value) {
    try {
      rawPricingConfig = JSON.parse(pricingSetting.value);
    } catch {}
  }

  const enrichedUsers = rawUsers.map((u: any) => {
    const successOrders = (u.orders || []).filter(
      (o: any) => o.status === "SUCCESS"
    );
    const subStatus = computeUserSubscriptionStatus(
      u,
      successOrders,
      rawPricingConfig
    );
    const resolvedOrders = (u.orders || []).map((o: any) => {
      if (o.orderType === "EBOOK" && o.product?.title) {
        return {
          ...o,
          resolvedTitle: o.product.title,
          resolvedPeriod: "Selamanya",
        };
      }
      const meta = resolvePackageMeta(o.orderType || "", rawPricingConfig);
      return {
        ...o,
        resolvedTitle: o.product?.title || meta.name,
        resolvedPeriod: meta.periodLabel,
      };
    });
    return {
      ...u,
      orders: resolvedOrders,
      subStatus,
    };
  });

  return {
    users: JSON.parse(JSON.stringify(enrichedUsers)),
    total: enrichedUsers.length,
  };
}

const getCachedAllDashboardUsers = unstable_cache(
  fetchAllDashboardUsersData,
  ["admin-all-users-list"],
  { revalidate: 3600, tags: ["admin-users-list", "admin-dashboard-stats"] }
);

export async function getAllDashboardUsersAction(forceFresh = false) {
  const session = await auth();
  if (
    !session?.user?.id ||
    !isAdminEmail(session?.user?.email)
  ) {
    return { users: [], total: 0 };
  }

  if (forceFresh) {
    return fetchAllDashboardUsersData();
  }
  return getCachedAllDashboardUsers();
}

export async function adminUpdateUserAccessAction(params: {
  userId: string;
  target: "book" | "tools" | "automation" | "threads" | "riset" | "plus" | "revoke_all";
  mode: "grant" | "revoke";
  days?: number;
}) {
  const session = await auth();
  if (
    !session?.user?.id ||
    !isAdminEmail(session?.user?.email)
  ) {
    return { success: false, message: "Unauthorized" };
  }

  const { userId, target, mode, days = 30 } = params;
  if (!userId) {
    return { success: false, message: "User ID tidak valid" };
  }

  try {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        role: true,
        hasProBook: true,
        proToolsExpiredAt: true,
        proAutomationExpiredAt: true,
        proThreadsExpiredAt: true,
        proRisetExpiredAt: true,
      },
    });

    if (!user) {
      return { success: false, message: "User tidak ditemukan" };
    }

    const now = new Date();
    const updateData: Record<string, any> = {};

    if (target === "revoke_all") {
      updateData.hasProBook = false;
      updateData.proToolsExpiredAt = null;
      updateData.proAutomationExpiredAt = null;
      (updateData as any).proThreadsExpiredAt = null;
      updateData.proRisetExpiredAt = null;
      if (user.role !== "ADMIN") {
        updateData.role = "FREE";
      }
    } else if (target === "book") {
      updateData.hasProBook = mode === "grant";
      if (mode === "grant" && user.role !== "ADMIN") {
        updateData.role = "PRO";
      }
    } else if (target === "tools") {
      updateData.proToolsExpiredAt =
        mode === "grant"
          ? addDurationToExpiry(user.proToolsExpiredAt, days, now)
          : null;
      if (mode === "grant" && user.role !== "ADMIN") {
        updateData.role = "PRO";
      }
    } else if (target === "automation") {
      updateData.proAutomationExpiredAt =
        mode === "grant"
          ? addDurationToExpiry(user.proAutomationExpiredAt, days, now)
          : null;
      if (mode === "grant" && user.role !== "ADMIN") {
        updateData.role = "PRO";
      }
    } else if (target === "threads") {
      (updateData as any).proThreadsExpiredAt =
        mode === "grant"
          ? addDurationToExpiry((user as any).proThreadsExpiredAt, days, now)
          : null;
      if (mode === "grant" && user.role !== "ADMIN") {
        updateData.role = "PRO";
      }
    } else if (target === "riset") {
      updateData.proRisetExpiredAt =
        mode === "grant"
          ? addDurationToExpiry(user.proRisetExpiredAt, days, now)
          : null;
      if (mode === "grant" && user.role !== "ADMIN") {
        updateData.role = "PRO";
      }
    } else if (target === "plus") {
      if (mode === "grant") {
        updateData.hasProBook = true;
        updateData.proToolsExpiredAt = addDurationToExpiry(
          user.proToolsExpiredAt,
          days,
          now
        );
        updateData.proAutomationExpiredAt = addDurationToExpiry(
          user.proAutomationExpiredAt,
          days,
          now
        );
        updateData.proRisetExpiredAt = addDurationToExpiry(
          user.proRisetExpiredAt,
          days,
          now
        );
        if (user.role !== "ADMIN") {
          updateData.role = "PRO";
        }
      }
    }

    if (mode === "grant" && target !== "revoke_all") {
      const grantOrderType =
        target === "book"
          ? "PRO_BOOK"
          : target === "tools"
          ? "PRO_TOOLS"
          : target === "automation"
          ? "PRO_AUTOMATION"
          : target === "threads"
          ? "PRO_THREADS"
          : target === "riset"
          ? "PRO_RISET_1M"
          : "PRO_PLUS";

      await prisma.order.create({
        data: {
          userId,
          orderType: grantOrderType,
          amount: 0,
          status: "SUCCESS",
          paymentMethod: "ADMIN_GRANT",
        },
      });
    }

    const updatedDbUser = await prisma.user.update({
      where: { id: userId },
      data: updateData,
      select: {
        id: true,
        email: true,
        role: true,
        hasProBook: true,
        proToolsExpiredAt: true,
        proAutomationExpiredAt: true,
        proThreadsExpiredAt: true,
        proRisetExpiredAt: true,
        orders: {
          where: { status: "SUCCESS" },
          select: { orderType: true, status: true, amount: true, paymentMethod: true, createdAt: true },
        },
      },
    });

    // If granting book or plus, also unlock active PRO ebooks in userOwnedProduct
    if (mode === "grant" && (target === "book" || target === "plus")) {
      const proProducts = await prisma.digitalProduct.findMany({
        where: { isActive: true, accessLevel: "PRO" },
        select: { id: true },
      });
      if (proProducts.length > 0) {
        await prisma.userOwnedProduct
          .createMany({
            data: proProducts.map((p) => ({
              userId,
              digitalProductId: p.id,
            })),
            skipDuplicates: true,
          })
          .catch(() => null);
      }
    }

    const updatedSubStatus = computeUserSubscriptionStatus(
      updatedDbUser,
      updatedDbUser.orders || []
    );

    const tags = [
      "admin-dashboard-stats",
      "admin-users-list",
      "user-session",
      "user-ownership",
      "user-orders",
    ];
    for (const tag of tags) {
      try {
        (revalidateTag as any)(tag, "default");
      } catch {
        try {
          (revalidateTag as any)(tag);
        } catch {}
      }
    }

    try {
      revalidatePath("/", "layout");
    } catch {}

    return {
      success: true,
      message: "Status akses user berhasil diperbarui!",
      updatedFields: JSON.parse(
        JSON.stringify({
          role: updatedDbUser.role,
          hasProBook: updatedDbUser.hasProBook,
          proToolsExpiredAt: updatedDbUser.proToolsExpiredAt,
          proAutomationExpiredAt: updatedDbUser.proAutomationExpiredAt,
          proThreadsExpiredAt: (updatedDbUser as any).proThreadsExpiredAt,
          proRisetExpiredAt: updatedDbUser.proRisetExpiredAt,
          subStatus: updatedSubStatus,
        })
      ),
    };
  } catch (error: any) {
    console.error("adminUpdateUserAccessAction error:", error);
    return {
      success: false,
      message: error?.message || "Gagal memperbarui akses user",
    };
  }
}

export async function recordFollowUpAction(
  orderId: string,
  type: "whatsapp" | "email",
  target: string
) {
  const session = await auth();
  if (!session?.user?.id || !isAdminEmail(session?.user?.email)) {
    return { success: false, message: "Akses ditolak (Bukan Admin)." };
  }

  if (!orderId) {
    return { success: false, message: "Order ID tidak valid." };
  }

  try {
    const setting = await prisma.appSetting.findUnique({
      where: { key: "FOLLOWUP_HISTORY" },
    }).catch(() => null);

    let historyMap: Record<string, any[]> = {};
    if (setting?.value) {
      try {
        historyMap = JSON.parse(setting.value);
      } catch (e) {
        historyMap = {};
      }
    }

    const currentOrderHistory = Array.isArray(historyMap[orderId]) ? historyMap[orderId] : [];
    const newEntry = {
      id: `fu_${Date.now()}_${Math.random().toString(36).substring(2, 7)}`,
      type,
      target,
      timestamp: new Date().toISOString(),
    };

    const updatedOrderHistory = [newEntry, ...currentOrderHistory];
    historyMap[orderId] = updatedOrderHistory;

    await prisma.appSetting.upsert({
      where: { key: "FOLLOWUP_HISTORY" },
      update: { value: JSON.stringify(historyMap) },
      create: { key: "FOLLOWUP_HISTORY", value: JSON.stringify(historyMap) },
    });

    return {
      success: true,
      history: updatedOrderHistory,
    };
  } catch (error: any) {
    console.error("recordFollowUpAction error:", error);
    return {
      success: false,
      message: error?.message || "Gagal menyimpan riwayat follow up.",
    };
  }
}

export async function sendFollowUpEmailAction(params: {
  orderId: string;
  toEmail: string;
  customerName: string;
  subject: string;
  message: string;
  productTitle?: string;
  productImage?: string;
}) {
  const session = await auth();
  if (!session?.user?.id || !isAdminEmail(session?.user?.email)) {
    return { success: false, message: "Akses ditolak (Bukan Admin)." };
  }

  if (!params.toEmail || !params.subject || !params.message) {
    return { success: false, message: "Parameter email tidak lengkap." };
  }

  if (!process.env.GMAIL_EMAIL || !process.env.GMAIL_APP_PASSWORD) {
    return {
      success: false,
      message: "Konfigurasi server email belum diatur di server (GMAIL_EMAIL / GMAIL_APP_PASSWORD).",
    };
  }

  try {
    const transporter = nodemailer.createTransport({
      service: "gmail",
      auth: {
        user: process.env.GMAIL_EMAIL,
        pass: process.env.GMAIL_APP_PASSWORD,
      },
    });

    // Format plain text into clean HTML paragraphs
    const formattedHtmlMessage = params.message
      .split("\n\n")
      .map(
        (p) =>
          `<p style="margin: 0 0 14px 0; line-height: 1.6; color: #374151;">${p
            .replace(/\n/g, "<br/>")
            .replace(/\*(.*?)\*/g, "<strong>$1</strong>")}</p>`
      )
      .join("");

    const fullHtml = `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif; max-width: 600px; margin: 0 auto; background-color: #ffffff; border: 1px solid #e5e7eb; border-radius: 12px; overflow: hidden;">
        <div style="background-color: #ea580c; padding: 22px 24px; text-align: center;">
          <h1 style="color: #ffffff; margin: 0; font-size: 20px; font-weight: 800; letter-spacing: -0.5px;">Ruang Creative Muslim</h1>
        </div>
        
        <div style="padding: 28px 24px;">
          ${
            params.productTitle
              ? `
            <div style="display: flex; align-items: center; gap: 14px; background-color: #f9fafb; border: 1px solid #f3f4f6; border-radius: 10px; padding: 12px 16px; margin-bottom: 22px;">
              ${
                params.productImage
                  ? `<img src="${
                      params.productImage.startsWith("http")
                        ? params.productImage
                        : "https://ruangcreativemuslim.com" + params.productImage
                    }" alt="${params.productTitle}" style="width: 52px; height: 64px; object-fit: contain; border-radius: 6px; background: #ffffff; border: 1px solid #e5e7eb;" />`
                  : ""
              }
              <div>
                <p style="margin: 0; font-size: 11px; text-transform: uppercase; color: #9ca3af; font-weight: 700; letter-spacing: 0.5px;">Informasi Pesanan</p>
                <p style="margin: 3px 0 0 0; font-size: 15px; font-weight: 700; color: #111827;">${params.productTitle}</p>
              </div>
            </div>
          `
              : ""
          }

          <div style="font-size: 15px; color: #374151;">
            ${formattedHtmlMessage}
          </div>
        </div>

        <div style="background-color: #f9fafb; padding: 16px 24px; text-align: center; border-top: 1px solid #f3f4f6;">
          <p style="margin: 0; font-size: 12px; color: #9ca3af; line-height: 1.5;">
            Pesan ini dikirim otomatis oleh tim <strong>Ruang Creative Muslim</strong>.<br/>
            Bila ada pertanyaan atau butuh bantuan lebih lanjut, Anda dapat langsung membalas email ini.
          </p>
        </div>
      </div>
    `;

    await transporter.sendMail({
      from: `"Ruang Creative Muslim" <${process.env.GMAIL_EMAIL}>`,
      to: params.toEmail,
      replyTo: process.env.GMAIL_EMAIL,
      subject: params.subject,
      text: params.message,
      html: fullHtml,
    });

    const recordRes = await recordFollowUpAction(params.orderId, "email", params.toEmail);

    return {
      success: true,
      message: "Email berhasil dikirim ke customer!",
      history: recordRes.success ? recordRes.history : [],
    };
  } catch (error: any) {
    console.error("sendFollowUpEmailAction error:", error);
    return {
      success: false,
      message: error?.message || "Gagal mengirim email follow up.",
    };
  }
}
