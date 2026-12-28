import { auth } from "@/auth";
import { redirect } from "next/navigation";
import { revalidateTag } from "next/cache";
import { getInstagramAutomationDataAction } from "@/app/actions/instagramAutomation";
import { getThreadsAutomationDataAction } from "@/app/actions/threadsAutomation";
import { getCachedAppUser, getCachedFeatures, getCachedQuotaConfig, getCachedHomepageCards } from "@/lib/cache";
import prisma from "@/lib/prisma";
import RuangAutomationClient from "./RuangAutomationClient";
import { isAdminEmail } from "@/lib/admin";
import { verifyPayment } from "@/app/actions/payment";

export const metadata = {
  title: "Ruang Automation | ruangcreativemuslim",
  description: "Pusat automasi balasan komentar, direct message, dan interaksi media sosial otomatis.",
};

export default async function RuangAutomationPage({
  searchParams,
}: {
  searchParams?: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const resolvedParams = searchParams ? await searchParams : {};
  if (resolvedParams?.order_id && typeof resolvedParams.order_id === "string") {
    try {
      await verifyPayment(resolvedParams.order_id);
    } catch (e) {
      console.error("Failed to verify payment on Ruang Automation:", e);
    }
  }

  const session = await auth();
  const isLoggedIn = !!session?.user;
  const isAdmin = isAdminEmail(session?.user?.email);

  const [allFeatures, quotaConfig, homepageCards] = await Promise.all([
    getCachedFeatures(),
    getCachedQuotaConfig(),
    getCachedHomepageCards(),
  ]);

  const isAutomationDisabled = homepageCards.find((c: any) => c.id === "ruang-automation")?.isActive === false;
  if (!isAdmin && isAutomationDisabled) {
    redirect("/");
  }

  const igFeature = allFeatures.find((f) => f.name === "Instagram Automation");
  const isAutoProOnly = igFeature ? igFeature.isProOnly : true;

  const threadsFeature = allFeatures.find((f) =>
    f.name.toLowerCase().includes("threads")
  );
  const isThreadsProOnly = threadsFeature ? threadsFeature.isProOnly : true;

  let isPro = isAdmin;
  let isProThreads = isAdmin;
  if (!isAdmin && session?.user?.id) {
    try {
      const dbUser = await getCachedAppUser(session.user.id);
      let hasAutomation = !!(
        (dbUser as any)?.proAutomationExpiredAt &&
        new Date((dbUser as any).proAutomationExpiredAt) > new Date()
      );
      let hasThreads = !!(
        (dbUser as any)?.proThreadsExpiredAt &&
        new Date((dbUser as any).proThreadsExpiredAt) > new Date()
      );

      // Jika diset Free Mode (!isAutoProOnly) dan user belum pernah punya masa aktif:
      // Berikan Free Trial sesuai kuota yang diset admin (default 3 hari)
      const trialUpdateData: Record<string, any> = {};
      if (!isAutoProOnly && !(dbUser as any)?.proAutomationExpiredAt) {
        const trialDays = quotaConfig.automationFreeTrialDays || 3;
        const trialExpiry = new Date();
        trialExpiry.setDate(trialExpiry.getDate() + trialDays);
        trialUpdateData.proAutomationExpiredAt = trialExpiry;
        trialUpdateData.automationAgentLimit = Math.max(1, (dbUser as any)?.automationAgentLimit || 1);
        hasAutomation = true;
      }

      if (!isThreadsProOnly && !(dbUser as any)?.proThreadsExpiredAt) {
        const trialDays = quotaConfig.automationFreeTrialDays || 3;
        const trialExpiry = new Date();
        trialExpiry.setDate(trialExpiry.getDate() + trialDays);
        trialUpdateData.proThreadsExpiredAt = trialExpiry;
        trialUpdateData.threadsAgentLimit = Math.max(1, (dbUser as any)?.threadsAgentLimit || 1);
        hasThreads = true;
      }

      if (Object.keys(trialUpdateData).length > 0) {
        await prisma.user.update({
          where: { id: session.user.id },
          data: trialUpdateData,
        });
        revalidateTag("user-session", "default");
        revalidateTag(`user-${session.user.id}`, "default");
      }

      isPro = hasAutomation || (dbUser as any)?.role === "ADMIN";
      isProThreads = hasThreads || (dbUser as any)?.role === "ADMIN";
    } catch (err) {
      console.error("Error checking pro status in RuangAutomationPage:", err);
    }
  }

  const initialAgentId = typeof resolvedParams.agentId === "string" ? resolvedParams.agentId : null;
  const rawPlatformParam = typeof resolvedParams.platform === "string" ? resolvedParams.platform : null;
  const initialPlatform: "instagram" | "threads" | null =
    rawPlatformParam === "threads"
      ? "threads"
      : rawPlatformParam === "instagram"
      ? "instagram"
      : null;

  if (initialAgentId && !isLoggedIn) {
    if (initialPlatform === "threads") {
      if (isThreadsProOnly) {
        redirect("/?pricing=true&cat=threads");
      } else {
        redirect(`/login?redirect=${encodeURIComponent(`/ruang-automation?platform=threads&agentId=${initialAgentId}`)}`);
      }
    } else if (isAutoProOnly) {
      redirect("/?pricing=true&cat=automation");
    } else {
      redirect(`/login?redirect=${encodeURIComponent(`/ruang-automation?platform=instagram&agentId=${initialAgentId}`)}`);
    }
  }

  let initialData = { agents: [], account: null, rules: [], stats: { totalComments: 0, totalDms: 0, totalFailed: 0, successRate: "100%" }, statsByAccount: {}, logs: [] };
  let initialThreadsData: any = null;
  if (isLoggedIn) {
    try {
      const [igRes, threadsRes] = await Promise.all([
        initialPlatform !== "threads"
          ? getInstagramAutomationDataAction(initialAgentId || undefined)
          : Promise.resolve(initialData),
        initialPlatform === "threads"
          ? getThreadsAutomationDataAction(initialAgentId || undefined)
          : Promise.resolve(null),
      ]);
      initialData = igRes;
      initialThreadsData = threadsRes;
    } catch (err) {
      console.error("Error fetching initialData in RuangAutomationPage:", err);
    }
  }

  return (
    <RuangAutomationClient
      initialData={initialData}
      initialThreadsData={initialThreadsData}
      isLoggedIn={isLoggedIn}
      isPro={isPro}
      isProThreads={isProThreads}
      isAdmin={isAdmin}
      isProOnly={isAutoProOnly}
      isThreadsProOnly={isThreadsProOnly}
      initialAgentId={initialAgentId}
      initialPlatform={initialPlatform}
    />
  );
}
