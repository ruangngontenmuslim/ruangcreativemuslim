"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { preload } from "swr";
import { getRuangBelajarDataAction } from "@/app/actions/ruangBelajar";
import { getInstagramAutomationDataAction } from "@/app/actions/instagramAutomation";
import {
  Flame,
  User,
} from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useTheme } from "next-themes";
import { useSession } from "next-auth/react";
import { Suspense } from "react";
import { isAdminUser } from "@/lib/admin";
import { HomeCardVisual } from "@/components/home/HomeCardVisuals";
import { HomepageCardConfig, DEFAULT_HOMEPAGE_CARDS } from "@/lib/homepage-cards";
import {
  mergePricingConfig,
  PricingCategoryKey,
} from "@/lib/pricing-packages";
import { PricingPackagesSection } from "@/components/pricing/PricingPackagesSection";

function HomeContent({
  initialPricingConfig,
  initialCards,
  initialIsAdmin = false,
}: {
  initialPricingConfig: any;
  initialCards?: HomepageCardConfig[];
  initialIsAdmin?: boolean;
}) {
  const router = useRouter();
  const { data: session } = useSession();
  const isLoggedIn = !!session?.user;
  const isAdmin = Boolean(initialIsAdmin || isAdminUser(session?.user));
  const searchParams = useSearchParams();
  const showPricingParam = searchParams.get("pricing") === "true";
  const [showPricing, setShowPricing] = useState(showPricingParam);
  const { theme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const pricingConfig = mergePricingConfig(initialPricingConfig);
  const promoText = pricingConfig.promoBanner?.text || "PROMO hingga 95%";
  const showPromo = pricingConfig.promoBanner?.show !== false;
  const cards = initialCards && initialCards.length > 0 ? initialCards : DEFAULT_HOMEPAGE_CARDS;
  const validCategories: PricingCategoryKey[] = ["ebook", "tools", "automation", "threads", "riset", "plus"];
  const catParam = searchParams.get("cat") as PricingCategoryKey | null;
  const [selectedPricingCategory, setSelectedPricingCategory] =
    useState<PricingCategoryKey>(
      catParam && validCategories.includes(catParam) ? catParam : "ebook"
    );

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setShowPricing(showPricingParam);
  }, [showPricingParam]);

  useEffect(() => {
    const cat = searchParams.get("cat") as PricingCategoryKey | null;
    if (cat && validCategories.includes(cat)) {
      setSelectedPricingCategory(cat);
    }
  }, [searchParams]);

  useEffect(() => {
    const handlePopState = () => {
      const search = new URLSearchParams(window.location.search);
      const isPricing = search.get("pricing") === "true";
      const cat = search.get("cat") as PricingCategoryKey | null;
      setShowPricing(isPricing);
      if (cat && validCategories.includes(cat)) {
        setSelectedPricingCategory(cat);
      }
      window.dispatchEvent(new CustomEvent("pricing-change", { detail: isPricing }));
    };
    const handlePricingEvent = (e: any) => {
      if (typeof e.detail === "boolean") {
        setShowPricing(e.detail);
      }
    };
    window.addEventListener("popstate", handlePopState);
    window.addEventListener("pricing-change", handlePricingEvent);
    return () => {
      window.removeEventListener("popstate", handlePopState);
      window.removeEventListener("pricing-change", handlePricingEvent);
    };
  }, []);

  const handleOpenPricing = () => {
    setShowPricing(true);
    window.history.pushState(null, "", "/?pricing=true");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("pricing-change", { detail: true }));
      window.dispatchEvent(new Event("app-shallow-navigate"));
    }
  };

  const handleClosePricing = () => {
    setShowPricing(false);
    window.history.pushState(null, "", "/");
    if (typeof window !== "undefined") {
      window.dispatchEvent(new CustomEvent("pricing-change", { detail: false }));
      window.dispatchEvent(new Event("app-shallow-navigate"));
    }
  };

  

  return (
    <>
      {/* MAIN CONTENT */}
      {!showPricing ? (
        <main className="flex-1 flex flex-col items-center justify-center px-4 sm:px-6 pt-4 md:pt-6 pb-20 sm:pb-28 text-center max-w-6xl mx-auto w-full overscroll-none select-none">
          {showPromo && (
            <button
              onClick={handleOpenPricing}
              draggable={false}
              className="group inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border border-amber-500/30 bg-amber-500/5 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors mb-6 select-none"
            >
              <Flame
                className="w-3.5 h-3.5 text-amber-500"
                fill="currentColor"
              />
              {promoText}
              <span className="ml-0.5 text-sm leading-none transition-transform duration-200 group-hover:translate-x-0.5">&rsaquo;</span>
            </button>
          )}

          <h1
            className={`text-3xl sm:text-4xl md:text-5xl font-extrabold font-heading mb-10 md:mb-12 tracking-tight transition-colors duration-300 text-gray-900 dark:text-[#F3F4F6] select-none`}
          >
            Mau mulai dari mana hari ini?
          </h1>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 w-full max-w-6xl">
            {cards.map((card) => {
              const isCardDisabledForPublic = card.isActive === false;

              // 1. NON-ADMIN & KARTU DINONAKTIFKAN: Tampilan redup dan tidak bisa diklik sama sekali
              if (isCardDisabledForPublic && !isAdmin) {
                return (
                  <div
                    key={card.id}
                    title={`${card.title} (Segera Hadir)`}
                    className="group relative flex flex-col justify-start rounded-xl border-2 p-6 text-left z-0 overflow-hidden bg-white/70 border-gray-200 dark:bg-[#141B31]/60 dark:border-[#2C3246] opacity-60 cursor-not-allowed select-none"
                  >
                    {card.showBadge && card.badgeText && (
                      <span className="absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white bg-gray-500 dark:bg-gray-600 shadow-sm z-10">
                        {card.badgeText}
                      </span>
                    )}
                    <div className="pointer-events-none grayscale opacity-80">
                      <HomeCardVisual id={card.id} />
                    </div>
                    <div className="relative mt-4 space-y-1">
                      <h2 className="font-heading text-lg font-bold leading-snug transition-colors duration-200 text-gray-500 dark:text-gray-400">
                        {card.title}
                      </h2>
                      <p className="text-sm leading-relaxed transition-colors duration-200 text-gray-400 dark:text-gray-500 line-clamp-3">
                        {card.description}
                      </p>
                    </div>
                  </div>
                );
              }

              // 2. ADMIN & KARTU DINONAKTIFKAN: Tampilan diredupkan seperti publik, ada badge "NONAKTIF (AKSES ADMIN)", tapi BISA DIKLIK
              if (isCardDisabledForPublic && isAdmin) {
                return (
                  <Link
                    key={card.id}
                    prefetch={true}
                    draggable={false}
                    href={card.href}
                    title={`${card.title} (Nonaktif untuk publik - Akses Admin aktif)`}
                    className="group relative flex flex-col justify-start rounded-xl border-2 p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(0,0,0,0.25)] cursor-pointer z-0 overflow-hidden bg-white/70 border-gray-200 hover:border-amber-400/60 dark:bg-[#141B31]/60 dark:border-[#2C3246] dark:hover:border-amber-500/50 opacity-70 hover:opacity-100 select-none"
                  >
                    <span className="absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-amber-700 bg-amber-100 dark:bg-amber-950/80 dark:text-amber-300 border border-amber-300/70 dark:border-amber-700/70 shadow-sm z-10">
                      NONAKTIF (AKSES ADMIN)
                    </span>
                    <div className="pointer-events-none grayscale opacity-80 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-200">
                      <HomeCardVisual id={card.id} />
                    </div>
                    <div className="relative mt-4 space-y-1">
                      <h2 className="font-heading text-lg font-bold leading-snug transition-colors duration-200 text-gray-600 dark:text-gray-300 group-hover:text-gray-900 dark:group-hover:text-white">
                        {card.title}
                      </h2>
                      <p className="text-sm leading-relaxed transition-colors duration-200 text-gray-400 dark:text-gray-500 line-clamp-3">
                        {card.description}
                      </p>
                    </div>
                  </Link>
                );
              }

              // 3. KARTU AKTIF NORMAL (Untuk semua pengguna)
              return (
                <Link
                  key={card.id}
                  prefetch={true}
                  draggable={false}
                  onMouseEnter={() => {
                    if (isLoggedIn) {
                      if (card.href === "/ruang-belajar") preload("ruangBelajar", getRuangBelajarDataAction);
                      else if (card.href === "/ruang-automation") preload("instagramAutomation", getInstagramAutomationDataAction);
                    }
                  }}
                  onTouchStart={() => {
                    if (isLoggedIn) {
                      if (card.href === "/ruang-belajar") preload("ruangBelajar", getRuangBelajarDataAction);
                      else if (card.href === "/ruang-automation") preload("instagramAutomation", getInstagramAutomationDataAction);
                    }
                  }}
                  href={card.href}
                  className="group relative flex flex-col justify-start rounded-xl border-2 p-6 text-left transition-all duration-150 hover:-translate-y-0.5 hover:shadow-[0_4px_16px_rgba(0,0,0,0.25)] cursor-pointer z-0 overflow-hidden bg-white border-gray-200 hover:border-gray-300 dark:bg-[#141B31] dark:border-[#2C3246] dark:hover:border-[#3E4766] select-none"
                >
                  {card.showBadge && card.badgeText && (
                    <span className="absolute top-3 right-3 rounded-full px-2.5 py-1 text-[10px] font-bold uppercase tracking-wider text-white bg-orange-500 shadow-sm z-10">
                      {card.badgeText}
                    </span>
                  )}
                  <div className="pointer-events-none">
                    <HomeCardVisual id={card.id} />
                  </div>
                  <div className="relative mt-4 space-y-1">
                    <h2 className="font-heading text-lg font-bold leading-snug transition-colors duration-200 text-gray-900 dark:text-[#F3F4F6]">
                      {card.title}
                    </h2>
                    <p className="text-sm leading-relaxed transition-colors duration-200 text-gray-600 dark:text-[#9CA3AF] line-clamp-3">
                      {card.description}
                    </p>
                  </div>
                </Link>
              );
            })}
          </div>
        </main>
      ) : (
        <PricingPackagesSection
          promoText={promoText}
          pricingConfig={pricingConfig}
          selectedPricingCategory={selectedPricingCategory}
          onSelectCategory={setSelectedPricingCategory}
          onClosePricing={handleClosePricing}
        />
      )}
    </>
  );
}

export default function HomePageClient({
  initialPricingConfig,
  initialCards,
  initialIsAdmin = false,
}: {
  initialPricingConfig: any;
  initialCards?: HomepageCardConfig[];
  initialIsAdmin?: boolean;
}) {
  return (
    <Suspense fallback={<div className="min-h-screen bg-gray-50 dark:bg-rn-dark-bg" />}>
      <HomeContent
        initialPricingConfig={initialPricingConfig}
        initialCards={initialCards}
        initialIsAdmin={initialIsAdmin}
      />
    </Suspense>
  );
}
