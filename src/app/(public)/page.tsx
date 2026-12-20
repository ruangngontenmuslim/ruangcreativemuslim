import type { Metadata } from "next";
import GuestHomeClient from "@/app/(app)/GuestHomeClient";
import { getPricingPackagesAction } from "@/app/actions/pengaturan";
import { getHomepageCardsAction } from "@/app/actions/adminSettings";
import MaintenanceView from "@/components/layout/MaintenanceView";
import {
  DEFAULT_MAINTENANCE_CONFIG,
  getCachedEbookCount,
  getCachedMaintenanceConfig,
  getCachedMemberCount,
} from "@/lib/cache";
import { DEFAULT_HOMEPAGE_CARDS } from "@/lib/homepage-cards";

export const metadata: Metadata = {
  title: "ruangcreativemuslim - Strategi Faceless Creator & Automasi AI",
  description: "Platform belajar ngonten faceless dan sistem tools AI terlengkap.",
};

// Static/ISR for guest traffic (invalidated immediately by Admin actions via revalidatePath("/"))
export const revalidate = 300;

export default async function PublicGuestHomePage() {
  const [
    pricingConfig,
    homepageCards,
    memberCount,
    ebookCount,
    maintenanceConfig,
  ] = await Promise.all([
    getPricingPackagesAction().catch(() => null),
    getHomepageCardsAction().catch(() => DEFAULT_HOMEPAGE_CARDS),
    getCachedMemberCount().catch(() => 0),
    getCachedEbookCount().catch(() => 0),
    getCachedMaintenanceConfig().catch(() => DEFAULT_MAINTENANCE_CONFIG),
  ]);

  if (maintenanceConfig?.isActive) {
    return <MaintenanceView config={maintenanceConfig} isAdmin={false} />;
  }

  return (
    <GuestHomeClient
      initialPricingConfig={pricingConfig}
      initialCards={homepageCards}
      initialIsAdmin={false}
      memberCount={memberCount.toString()}
      ebookCount={ebookCount}
      userRole="USER"
      badgeName="FREE"
      forceGuestMode={true}
    />
  );
}
