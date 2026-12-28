import { calculateSubscriptionFulfillment } from "@/lib/subscription-utils";

async function applyPlatformAgentExpiry(
  accountDelegate: any,
  existingAccounts: any[],
  days: number,
  hasExpiredAgent: boolean,
  isAddingSlot: boolean,
  now: Date
) {
  if (days <= 0) return;

  if (hasExpiredAgent) {
    const expiredTarget = existingAccounts.find(
      (acc: any) => !acc.expiredAt || new Date(acc.expiredAt) <= now
    );
    if (expiredTarget) {
      const cur =
        expiredTarget.expiredAt && new Date(expiredTarget.expiredAt) > now
          ? new Date(expiredTarget.expiredAt)
          : now;
      const newAgentExpiry = new Date(cur.getTime() + days * 86400000);
      await accountDelegate.update({
        where: { id: expiredTarget.id },
        data: { expiredAt: newAgentExpiry, isActive: true },
      });
    }
  } else if (!isAddingSlot && existingAccounts.length > 0) {
    const target = existingAccounts[0];
    const cur =
      target.expiredAt && new Date(target.expiredAt) > now
        ? new Date(target.expiredAt)
        : now;
    const newAgentExpiry = new Date(cur.getTime() + days * 86400000);
    await accountDelegate.update({
      where: { id: target.id },
      data: { expiredAt: newAgentExpiry, isActive: true },
    });
  }
}

/**
 * Shared transactional subscription fulfillment for Midtrans actions & webhooks.
 * Handles User PRO expiry, Instagram & Threads agent slots/renewals, and bundled e-books.
 */
export async function fulfillOrderSubscriptionInTx(
  tx: any,
  params: {
    order: {
      userId: string;
      orderType: string;
      addonIds?: unknown;
    };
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
    rawPricingConfig: any;
  }
) {
  const { order, currentUser, rawPricingConfig } = params;
  const now = new Date();

  const [existingIgAccounts, existingThreadsAccounts] = await Promise.all([
    tx.instagramAccount.findMany({
      where: { userId: order.userId },
      orderBy: { createdAt: "asc" },
    }),
    tx.threadsAccount.findMany({
      where: { userId: order.userId },
      orderBy: { createdAt: "asc" },
    }),
  ]);

  const currentIgLimit = currentUser?.automationAgentLimit || 1;
  const hasExpiredIgAgent = existingIgAccounts.some(
    (acc: any) => !acc.expiredAt || new Date(acc.expiredAt) <= now
  );
  const isAddingAgentSlot = existingIgAccounts.length >= currentIgLimit && !hasExpiredIgAgent;

  const currentThreadsLimit = currentUser?.threadsAgentLimit || 1;
  const hasExpiredThreadsAgent = existingThreadsAccounts.some(
    (acc: any) => !acc.expiredAt || new Date(acc.expiredAt) <= now
  );
  const isAddingThreadsSlot =
    existingThreadsAccounts.length >= currentThreadsLimit && !hasExpiredThreadsAgent;

  const { meta, updateData } = calculateSubscriptionFulfillment({
    orderType: order.orderType,
    currentUser,
    rawPricingConfig,
    isAddingAgentSlot,
    isAddingThreadsSlot,
  });

  await tx.user.update({
    where: { id: order.userId },
    data: updateData,
  });

  const autoDays =
    meta.category === "automation" || meta.category === "plus"
      ? meta.durationDays > 0
        ? meta.durationDays
        : 30
      : meta.bundledRooms?.automationDays || 0;

  await applyPlatformAgentExpiry(
    tx.instagramAccount,
    existingIgAccounts,
    autoDays,
    hasExpiredIgAgent,
    isAddingAgentSlot,
    now
  );

  const threadsDays =
    meta.category === "threads"
      ? meta.durationDays > 0
        ? meta.durationDays
        : 30
      : meta.bundledRooms?.threadsDays || 0;

  await applyPlatformAgentExpiry(
    tx.threadsAccount,
    existingThreadsAccounts,
    threadsDays,
    hasExpiredThreadsAgent,
    isAddingThreadsSlot,
    now
  );

  const allGrantIds = Array.from(
    new Set([
      ...(meta.bundledProductIds || []),
      ...(order.addonIds && Array.isArray(order.addonIds) ? (order.addonIds as string[]) : []),
    ])
  ).filter(Boolean);

  if (allGrantIds.length > 0) {
    await tx.userOwnedProduct.createMany({
      data: allGrantIds.map((pid) => ({
        userId: order.userId,
        digitalProductId: pid,
      })),
      skipDuplicates: true,
    });
  }
}
