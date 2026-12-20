import { NextResponse } from "next/server";
import { auth } from "@/auth";
import { isAdminEmail } from "@/lib/admin";
import { getCachedAppUser, getCachedUserOrders } from "@/lib/cache";
import { computeUserSubscriptionStatus } from "@/lib/subscription-utils";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return NextResponse.json(
        { isLoggedIn: false, userRole: "USER", badgeName: "FREE" },
        { headers: { "Cache-Control": "private, no-store" } }
      );
    }

    let isAdmin = isAdminEmail(session.user.email);
    let userRole = isAdmin ? "ADMIN" : "USER";
    let badgeName = "FREE";

    const [dbUser, userOrders] = await Promise.all([
      getCachedAppUser(session.user.id),
      getCachedUserOrders(session.user.id),
    ]);

    if (dbUser) {
      const subStatus = computeUserSubscriptionStatus(dbUser, userOrders);
      isAdmin = isAdmin || subStatus.isAdmin;
      userRole = isAdmin ? "ADMIN" : subStatus.isPro ? "PRO" : "USER";
      badgeName = subStatus.badgeName;
    }

    return NextResponse.json(
      { isLoggedIn: true, userRole, badgeName },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  } catch (error) {
    console.error("Failed to fetch nav user status:", error);
    return NextResponse.json(
      { isLoggedIn: false, userRole: "USER", badgeName: "FREE" },
      { headers: { "Cache-Control": "private, no-store" } }
    );
  }
}
