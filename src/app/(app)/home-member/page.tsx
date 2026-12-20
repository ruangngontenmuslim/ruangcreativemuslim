import type { Metadata } from "next";
import { redirect } from "next/navigation";
import HomePageClient from "../HomePageClient";
import GuestHomeClient from "../GuestHomeClient";
import { getPricingPackagesAction } from "@/app/actions/pengaturan";
import { getHomepageCardsAction } from "@/app/actions/adminSettings";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/admin";
import {
  getCachedAppUser,
  getCachedEbookCount,
  getCachedMemberCount,
  getCachedUserOrders,
} from "@/lib/cache";
import { computeUserSubscriptionStatus } from "@/lib/subscription-utils";
import { verifyPayment } from "@/app/actions/payment";
import prisma from "@/lib/prisma";

export const metadata: Metadata = {
  title: "ruangcreativemuslim - Strategi Faceless Creator & Automasi AI",
  description: "Platform belajar ngonten faceless dan sistem tools AI terlengkap.",
};

export const dynamic = "force-dynamic";

export default async function MemberHomePage(props: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const searchParams = props.searchParams ? await props.searchParams : {};
  const orderId =
    typeof searchParams.order_id === "string" ? searchParams.order_id : undefined;

  if (orderId) {
    try {
      await verifyPayment(orderId);
      const order = await prisma.order.findUnique({
        where: { id: orderId },
        include: { product: true },
      });

      if (order) {
        if (order.orderType === "EBOOK") {
          if (order.product?.slug) {
            redirect(`/ruang-belajar/${order.product.slug}?order_id=${order.id}`);
          } else {
            redirect(`/ruang-belajar?order_id=${order.id}`);
          }
        } else if (order.orderType.toUpperCase().includes("RISET")) {
          redirect(`/ruang-riset?order_id=${order.id}`);
        } else if (order.orderType.toUpperCase().includes("AUTO")) {
          redirect(`/ruang-automation?order_id=${order.id}`);
        } else if (
          order.orderType.toUpperCase().includes("TOOLS") ||
          order.orderType.toUpperCase().includes("PLUS")
        ) {
          redirect(`/ruang-ngonten?order_id=${order.id}`);
        }
      }
    } catch (err: unknown) {
      const e = err as { message?: string; digest?: string };
      if (e?.message === "NEXT_REDIRECT" || e?.digest?.startsWith("NEXT_REDIRECT")) {
        throw err;
      }
      console.error("Error verifying payment on Homepage:", err);
    }
  }

  const [pricingConfig, homepageCards, session, memberCount, ebookCount] =
    await Promise.all([
      getPricingPackagesAction(),
      getHomepageCardsAction(),
      auth(),
      getCachedMemberCount().catch(() => 0),
      getCachedEbookCount().catch(() => 0),
    ]);

  const isLoggedIn = !!session?.user;
  const isGuestModeParam = searchParams?.mode === "guest";
  const showGuestRedesign = !isLoggedIn || isGuestModeParam;

  let isAdmin = false;
  let userRole = "USER";
  let badgeName = "FREE";

  if (session?.user?.email) {
    if (isAdminEmail(session.user.email)) {
      isAdmin = true;
      userRole = "ADMIN";
    }
    if (session?.user?.id) {
      try {
        const [dbUser, userOrders] = await Promise.all([
          getCachedAppUser(session.user.id),
          getCachedUserOrders(session.user.id),
        ]);
        if (dbUser) {
          const subStatus = computeUserSubscriptionStatus(dbUser, userOrders);
          isAdmin = isAdmin || subStatus.isAdmin;
          userRole = subStatus.isAdmin
            ? "ADMIN"
            : subStatus.isPro
              ? "PRO"
              : "USER";
          badgeName = subStatus.badgeName;
        }
      } catch {}
    }
  }

  if (showGuestRedesign) {
    return (
      <GuestHomeClient
        initialPricingConfig={pricingConfig}
        initialCards={homepageCards}
        initialIsAdmin={isAdmin}
        memberCount={memberCount.toString()}
        ebookCount={ebookCount}
        userRole={userRole}
        badgeName={badgeName}
        forceGuestMode={isLoggedIn && isGuestModeParam}
        isModeGuestParam={isGuestModeParam}
      />
    );
  }

  return (
    <HomePageClient
      initialPricingConfig={pricingConfig}
      initialCards={homepageCards}
      initialIsAdmin={isAdmin}
    />
  );
}
