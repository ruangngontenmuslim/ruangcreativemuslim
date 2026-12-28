"use client";

import React, { Suspense, useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { ArrowUpRight, BookOpen, Flame, User } from "lucide-react";
import "@/components/preview/preview.css";
import { isAdminUser } from "@/lib/admin";
import { DEFAULT_HOMEPAGE_CARDS, HomepageCardConfig } from "@/lib/homepage-cards";
import {
  mergePricingConfig,
  PricingCategoryKey,
} from "@/lib/pricing-packages";
import { LanyardNameTag } from "@/components/preview/LanyardNameTag";
import { FigmaSelectionOverlay } from "@/components/preview/FigmaSelectionOverlay";
import { FolderCard3D } from "@/components/preview/FolderCard3D";
import { NavbarUserControls } from "@/components/layout/NavbarUserControls";
import { GuestSocialFooterContent } from "@/components/layout/Footer";
import { PricingPackagesSection } from "@/components/pricing/PricingPackagesSection";
import { LockedViewportScrollContainer } from "@/components/ui/LockedViewportScrollContainer";

interface BubblePhase {
  text: string;
  bgClass: string;
}

const PROMO_HIGHLIGHTS = [
  {
    title: "Ruang Belajar",
    detail: "Materi & e-book panduan faceless creator terlengkap",
  },
  {
    title: "Ruang Ngonten",
    detail: "Sistem AI bantu riset ide, script, sampai produksi konten",
  },
  {
    title: "Ruang Riset",
    detail: "Bongkar tren & analisis video viral kompetitor",
  },
] as const;

function FrameSectionHeading({ label }: { label: string }) {
  return (
    <div className="mb-2.5 flex items-center gap-1.5 text-[12px] font-semibold tracking-tight text-[#6B6B6B] dark:text-[#9CA3AF]">
      <span className="font-mono text-[13px] opacity-75">#</span>
      <span>{label}</span>
    </div>
  );
}

const VALID_PRICING_CATEGORIES: PricingCategoryKey[] = [
  "ebook",
  "tools",
  "automation",
  "threads",
  "riset",
  "plus",
];

function GuestHomeSearchSync({
  onSync,
}: {
  onSync: (pricing: boolean, cat: PricingCategoryKey | null, guest: boolean) => void;
}) {
  const searchParams = useSearchParams();
  useEffect(() => {
    const rawCat = searchParams.get("cat") as PricingCategoryKey | null;
    const validCat =
      rawCat && VALID_PRICING_CATEGORIES.includes(rawCat) ? rawCat : null;
    onSync(
      searchParams.get("pricing") === "true",
      validCat,
      searchParams.get("mode") === "guest"
    );
  }, [searchParams, onSync]);
  return null;
}

function GuestHomeContent({
  initialPricingConfig,
  initialCards,
  initialIsAdmin = false,
  followerCount = "154K",
  memberCount = "0",
  ebookCount = 0,
  userRole = "USER",
  badgeName = "FREE",
  forceGuestMode = false,
  isModeGuestParam = false,
}: {
  initialPricingConfig: any;
  initialCards?: HomepageCardConfig[];
  initialIsAdmin?: boolean;
  followerCount?: string;
  memberCount?: string;
  ebookCount?: number;
  userRole?: string;
  badgeName?: string;
  forceGuestMode?: boolean;
  isModeGuestParam?: boolean;
}) {
  const { data: session } = useSession();
  const isLoggedIn = forceGuestMode ? false : !!session?.user;
  const isAdmin = Boolean(!forceGuestMode && (initialIsAdmin || isAdminUser(session?.user)));

  const [showPricing, setShowPricing] = useState(false);
  const [isModeGuest, setIsModeGuest] = useState(Boolean(isModeGuestParam));
  const pricingConfig = mergePricingConfig(initialPricingConfig);
  const promoText = pricingConfig.promoBanner?.text || "PROMO hingga 95%";
  const showPromo = pricingConfig.promoBanner?.show !== false;
  const cards =
    initialCards && initialCards.length > 0 ? initialCards : DEFAULT_HOMEPAGE_CARDS;

  const [selectedPricingCategory, setSelectedPricingCategory] =
    useState<PricingCategoryKey>("ebook");

  const handleSearchSync = useCallback(
    (pricing: boolean, cat: PricingCategoryKey | null, guest: boolean) => {
      setShowPricing(pricing);
      if (cat) setSelectedPricingCategory(cat);
      setIsModeGuest(Boolean(isModeGuestParam) || guest);
    },
    [isModeGuestParam]
  );

  // Live follower count sync for canvas topbar pill
  const [followers, setFollowers] = useState(followerCount);
  useEffect(() => {
    fetch("/api/instagram")
      .then((res) => res.json())
      .then((data) => {
        if (data.formatted) setFollowers(data.formatted);
        else if (data.followers) setFollowers(Math.floor(data.followers / 1000) + "K");
      })
      .catch(() => {});
  }, []);

  const scrollContainerRef = useRef<HTMLDivElement | null>(null);
  const canvasWrapRef = useRef<HTMLDivElement | null>(null);
  const defaultSelRef = useRef<HTMLSpanElement | null>(null);
  const lanyardHolderRef = useRef<HTMLDivElement | null>(null);

  // Animated typing speech bubble styled with cuan-faceless Lime (#DCE888), Olive (#768D32), and Dark (#272D39) tags
  const bubblePhases: BubblePhase[] = [
    {
      text: "halo, saya Abu Harits",
      bgClass: "bg-[#DCE888] text-[#272D39] border-[1.75px] border-[#272D39] shadow-[0_3px_0_#282E3B]",
    },
    ...(showPromo
      ? [
          {
            text: `${promoText} ›`,
            bgClass: "bg-[#768D32] text-white border-[1.75px] border-[#272D39] shadow-[0_3px_0_#282E3B]",
          },
        ]
      : []),
    {
      text: "ngonten tanpa wajah",
      bgClass: "bg-[#272D39] text-[#DCE888] border-[1.75px] border-[#272D39] shadow-[0_3px_0_#191E27]",
    },
    {
      text: `${memberCount} member aktif`,
      bgClass: "bg-[#DCE888] text-[#272D39] border-[1.75px] border-[#272D39] shadow-[0_3px_0_#282E3B]",
    },
  ];

  const [phaseIdx, setPhaseIdx] = useState(0);
  const [typedLen, setTypedLen] = useState(bubblePhases[0].text.length);
  const [isDeleting, setIsDeleting] = useState(false);
  const currentPhase = bubblePhases[phaseIdx % bubblePhases.length];

  useEffect(() => {
    const fullText = currentPhase.text;

    if (!isDeleting && typedLen === fullText.length) {
      const pauseMs = phaseIdx === 0 ? 5500 : 2800;
      const t = setTimeout(() => setIsDeleting(true), pauseMs);
      return () => clearTimeout(t);
    }

    if (isDeleting && typedLen === 0) {
      const t = setTimeout(() => {
        setIsDeleting(false);
        setPhaseIdx((prev) => (prev + 1) % bubblePhases.length);
      }, 240);
      return () => clearTimeout(t);
    }

    const t = setTimeout(() => {
      setTypedLen((prev) => prev + (isDeleting ? -1 : 1));
    }, isDeleting ? 24 : 46);

    return () => clearTimeout(t);
  }, [typedLen, isDeleting, phaseIdx, currentPhase.text, bubblePhases.length]);

  useEffect(() => {
    const handlePopState = () => {
      const search = new URLSearchParams(window.location.search);
      const isPricing = search.get("pricing") === "true";
      const cat = search.get("cat") as PricingCategoryKey | null;
      setShowPricing(isPricing);
      setIsModeGuest(Boolean(isModeGuestParam) || search.get("mode") === "guest");
      if (cat && VALID_PRICING_CATEGORIES.includes(cat)) {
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
  }, [isModeGuestParam]);

  const guestQuery = isModeGuest ? "&mode=guest" : "";
  const guestBaseHref = isModeGuest ? "/?mode=guest" : "/";

  const handleOpenPricing = () => {
    setShowPricing(true);
    window.history.pushState(null, "", `/?pricing=true${guestQuery}`);
    window.dispatchEvent(new CustomEvent("pricing-change", { detail: true }));
    window.dispatchEvent(new Event("app-shallow-navigate"));
  };

  const handleClosePricing = () => {
    setShowPricing(false);
    window.history.pushState(null, "", guestBaseHref);
    window.dispatchEvent(new CustomEvent("pricing-change", { detail: false }));
    window.dispatchEvent(new Event("app-shallow-navigate"));
  };

  // Pricing click retains original app view without custom redesign
  if (showPricing) {
    return (
      <>
        <Suspense fallback={null}>
          <GuestHomeSearchSync onSync={handleSearchSync} />
        </Suspense>
        <PricingPackagesSection
          promoText={promoText}
          pricingConfig={pricingConfig}
          selectedPricingCategory={selectedPricingCategory}
          onSelectCategory={setSelectedPricingCategory}
          onClosePricing={handleClosePricing}
        />
      </>
    );
  }

  return (
    <LockedViewportScrollContainer
      externalRef={scrollContainerRef}
      className="pv-guest-shell w-full"
    >
      <Suspense fallback={null}>
        <GuestHomeSearchSync onSync={handleSearchSync} />
      </Suspense>
      {/* Centered 680px Rigid Box-Grid Canvas matching cuan-faceless lock structure */}
      <div className="preview-canvas-bg mx-auto w-full max-w-[680px] min-h-full sm:border-x border-[#272D39]/15 dark:border-white/10 shadow-[0_0_40px_rgba(39,45,57,0.06)] flex flex-col justify-between overflow-x-clip">
        <div
          ref={canvasWrapRef}
          className="relative w-full px-4 sm:px-9 pt-6 sm:pt-8 pb-8 sm:pb-10 flex flex-col gap-7 sm:gap-8 select-none"
        >
        {/* Dynamic Figma Selection Box */}
        <FigmaSelectionOverlay
          containerRef={canvasWrapRef}
          defaultTargetRef={defaultSelRef}
        />

        {/* ==============================================================
            TOP HEADER + HERO GRID (Enough top room for visible Olive lanyard strap)
           ============================================================== */}
        <section className="relative">
          <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-x-3 sm:gap-x-7 items-start">
            {/* LEFT COLUMN: Clean Text-Only Topbar Pill + Speech Bubble + Hero Copy */}
            <div className="min-w-0 flex flex-col items-start text-left">
              {/* Row 1: Text-Only Topbar Pill + cuan-faceless Lime Login CTA */}
              <header className="w-full mb-5 flex items-center">
                <div className="inline-flex items-center justify-between gap-2 sm:gap-2.5 max-w-full rounded-[12px] bg-white dark:bg-[#1C212B] border-[1.75px] border-[#272D39]/20 dark:border-white/15 py-1.5 px-2.5 sm:px-3 shadow-[0_2px_6px_rgba(39,45,57,0.06)]">
                  <Link
                    href={guestBaseHref}
                    onClick={(e) => {
                      e.preventDefault();
                      handleClosePricing();
                    }}
                    className="flex items-center shrink-0 group"
                  >
                    <span className="font-extrabold text-[11px] sm:text-[14.5px] tracking-[-0.025em] sm:tracking-tight text-[#272D39] dark:text-white whitespace-nowrap group-hover:opacity-75">
                      ruangcreativemuslim
                    </span>
                  </Link>

                  <NavbarUserControls
                    userRole={userRole}
                    badgeName={badgeName}
                    compact={true}
                    hideThemeOnMobile={false}
                    forceGuestMode={forceGuestMode}
                    loginClassName="inline-flex items-center justify-center px-2.5 sm:px-3.5 py-1 rounded-[8px] font-extrabold text-[10.5px] sm:text-xs bg-[#DCE888] hover:bg-[#E4EF96] text-[#272D39] border-[1.75px] border-[#272D39] shadow-[0_2.5px_0_#282E3B] active:translate-y-0.5 active:shadow-none transition-all shrink-0"
                    onUpgradeClick={(e) => {
                      e.preventDefault();
                      handleOpenPricing();
                    }}
                  />
                </div>
              </header>

              {/* Row 2: Animated Typing Speech Bubble (cuan-faceless tag colors) */}
              <div className="mb-4 min-h-[34px] flex items-start">
                <button
                  type="button"
                  onClick={handleOpenPricing}
                  title="Lihat promo terbaru"
                  className={`relative inline-flex items-center px-3 sm:px-3.5 py-1.5 rounded-[10px] text-[11px] sm:text-[13px] font-bold tracking-tight transition-colors duration-300 cursor-pointer ${currentPhase.bgClass}`}
                >
                  <span className="pv-caret inline-block w-[1.5px] h-[13px] bg-current opacity-85 mr-1.5" />
                  <span className="whitespace-nowrap">
                    {currentPhase.text.slice(0, typedLen)}
                  </span>
                  <span
                    aria-hidden="true"
                    className="absolute left-4 -bottom-[5.5px] w-2.5 h-2.5 rotate-45 bg-inherit border-r-[1.75px] border-b-[1.75px] border-[#272D39]"
                  />
                </button>
              </div>

              {/* Contrast Hero Headline + Aligned Subheadline alongside lower Name Tag */}
              <h1 className="text-left">
                <span className="pv-serif-italic block whitespace-nowrap text-[clamp(22px,5.5vw,31px)] sm:text-[36px] leading-[1.15] tracking-[-0.02em] text-[#272D39]/85 dark:text-[#D1D5DB] mb-1.5">
                  ngonten faceless
                </span>
                <span
                  ref={defaultSelRef}
                  className="inline-block whitespace-nowrap font-extrabold text-[clamp(31px,7.8vw,46px)] sm:text-[58px] leading-[0.98] tracking-[-0.045em] text-[#272D39] dark:text-white pr-1 pb-1.5"
                >
                  dari nol.
                </span>
              </h1>

              <div className="mt-2.5 sm:mt-3.5 text-left space-y-0.5 text-[12.5px] sm:text-[15px] leading-[1.48] sm:max-w-[390px]">
                <p className="text-[#272D39]/75 dark:text-[#9CA3AF]">
                  Bingung mulai ngonten faceless?
                </p>
                <p className="font-extrabold text-[#272D39] dark:text-white">
                  Saya jalanin duluan, kamu tinggal ikutin.
                </p>
              </div>
            </div>

            {/* RIGHT COLUMN: Hanging Olive Lanyard Name Tag (clear strap above clip + elastic drag) */}
            <div className="relative z-20 self-start mr-0.5 sm:mr-0">
              <LanyardNameTag
                holderRef={lanyardHolderRef}
                scrollContainerRef={scrollContainerRef}
              />
            </div>
          </div>
        </section>

        {/* ==============================================================
            CENTERED LIVE FOLLOWER & MEMBER SOCIAL PROOF ABOVE # Promo (always 1 line)
           ============================================================== */}
        <div className="flex justify-center -my-1">
          <div className="inline-flex flex-nowrap items-center justify-center whitespace-nowrap gap-1.5 sm:gap-4 rounded-[14px] bg-white dark:bg-[#1C212B] border-[1.75px] border-[#272D39] dark:border-white/20 px-3 sm:px-7 py-2 sm:py-2.5 text-[11px] sm:text-[14px] font-semibold text-[#272D39]/80 dark:text-[#D1D5DB] shadow-[0_3px_0_#282E3B]">
            <span className="inline-flex items-center gap-1 sm:gap-1.5 text-[#768D32] dark:text-[#DCE888] font-extrabold uppercase tracking-wide shrink-0">
              <span className="w-2 h-2 sm:w-2.5 sm:h-2.5 rounded-full bg-[#768D32] dark:bg-[#DCE888] animate-pulse" />
              LIVE
            </span>
            <span className="text-[#272D39]/20 dark:text-white/15">•</span>
            <span className="inline-flex items-center gap-1 sm:gap-1.5 tabular-nums">
              <User className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#768D32] dark:text-[#DCE888] shrink-0" />
              <strong className="font-extrabold text-[#272D39] dark:text-white">
                {followers}
              </strong>
              <span>Follower</span>
            </span>
            <span className="text-[#272D39]/20 dark:text-white/15">•</span>
            <span className="inline-flex items-center gap-1 sm:gap-1.5 tabular-nums">
              <BookOpen className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#768D32] dark:text-[#DCE888] shrink-0" />
              <strong className="font-extrabold text-[#272D39] dark:text-white">
                {memberCount}
              </strong>
              <span>Member</span>
            </span>
          </div>
        </div>

        {/* ==============================================================
            SECTION 2: # Promo — 2-BOOK SHOWCASE + CLEAN CUAN-FACELESS CARD (NO GRID)
           ============================================================== */}
        <section>
          <FrameSectionHeading label="Promo" />
          <div className="pv-promo-cover-wrap grid grid-cols-[144px_minmax(0,1fr)] sm:grid-cols-[318px_minmax(0,1fr)] items-center gap-3.5 sm:gap-5">
            <img
              src="/preview/solusi-books-only.webp"
              alt="Ebook Ruang Ngonten Faceless dan 30 Day Creator Challenge"
              draggable={false}
              decoding="async"
              className="w-full h-auto aspect-[674/548] object-contain block dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]"
            />
            <div className="text-left space-y-2 sm:space-y-3">
              <p className="text-[11.5px] sm:text-[14.5px] leading-[1.45] sm:leading-[1.52] text-[#272D39] dark:text-[#E5E7EB] font-normal">
                Semua yang kamu butuhkan untuk mulai ngonten dari nol, cukup
                dalam 1 ebook.
              </p>
              <p className="text-[11.5px] sm:text-[14.5px] leading-[1.45] sm:leading-[1.52] text-[#272D39] dark:text-[#E5E7EB] font-normal">
                Ikuti panduan{" "}
                <strong className="font-bold text-[#272D39] dark:text-white">
                  30 Day Creator Challenge
                </strong>
                , praktekkan langkah demi langkah, dan mulai perjalananmu
                sebagai content creator!
              </p>
              <div className="pt-0.5 sm:pt-1">
                <span className="inline-flex items-center px-3 py-1 sm:px-4 sm:py-1.5 rounded-full bg-[#DCE888] text-[#272D39] text-[11px] sm:text-[15.5px] font-extrabold tracking-tight border-[1.75px] sm:border-[2px] border-[#272D39] dark:border-[#0B0D11] shadow-[2px_3px_0_#282E3B] dark:shadow-[2px_3px_0_#000000] -rotate-[1.5deg]">
                  1000+ Pembaca
                </span>
              </div>
            </div>
          </div>
          <div
            data-sel-item="true"
            className="pv-promo-card relative p-5 sm:p-7 text-left text-[#272D39] dark:text-white"
          >
            <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-[8px] bg-[#272D39] text-[#DCE888] text-[10px] sm:text-[10.5px] font-extrabold uppercase tracking-wider mb-3.5">
              <span className="w-2 h-2 rounded-full bg-[#FF6C6D] animate-pulse" />
              <span>{showPromo ? promoText : "AKSES PRO"}</span>
            </div>

            <h2 className="text-[19px] sm:text-[24px] font-extrabold tracking-tight leading-snug text-[#272D39] dark:text-white">
              Pilih Paket Belajar &amp; Tools AI
            </h2>

            <p className="mt-2 text-[13.5px] sm:text-[14.5px] leading-[1.56] text-[#272D39]/80 dark:text-white/75">
              <strong className="text-[#272D39] dark:text-white font-bold">
                Sekali bayar atau langganan hemat.
              </strong>{" "}
              Cocok untuk pemula dari nol yang mau bangun akun faceless tanpa tampil muka.
            </p>

            <ul className="mt-4 sm:mt-4.5 pt-3.5 sm:pt-4 border-t-[1.5px] border-dashed border-[#272D39]/20 dark:border-white/15 space-y-2.5 text-[13px] sm:text-[14px] font-medium text-[#272D39] dark:text-white/90">
              {PROMO_HIGHLIGHTS.map((item) => (
                <li key={item.title} className="flex items-start gap-2.5">
                  <span
                    aria-hidden="true"
                    className="mt-0.5 w-[20px] h-[20px] rounded-full bg-[#768D32] border-[1.5px] border-[#272D39] inline-flex items-center justify-center shrink-0"
                  >
                    <svg viewBox="0 0 16 16" fill="none" className="w-3 h-3 text-white">
                      <path
                        d="M3.5 8.5L6.5 11.5L12.5 4.75"
                        stroke="currentColor"
                        strokeWidth="2.3"
                        strokeLinecap="round"
                        strokeLinejoin="round"
                      />
                    </svg>
                  </span>
                  <span>
                    <strong className="font-bold">{item.title}</strong> ({item.detail})
                  </span>
                </li>
              ))}
            </ul>

            <button
              type="button"
              onClick={handleOpenPricing}
              className="pv-cta-btn group mt-5 w-full py-3 px-4 rounded-[14px] font-extrabold text-[14px] flex items-center justify-center gap-2 cursor-pointer"
            >
              <span>Lihat semua paket promo</span>
              <span className="transition-transform duration-200 group-hover:translate-x-1">
                →
              </span>
            </button>
          </div>
        </section>

        {/* ==============================================================
            SECTION 3: # Produk — CLEAN 2x2 SKEUOMORPHIC 3D COLORED FOLDERS
           ============================================================== */}
        <section className="relative">
          <FrameSectionHeading label="Produk" />

          <div className="grid grid-cols-2 gap-3.5 sm:gap-5 w-full">
            {cards.map((card) => {
              const summaryMap: Record<string, string> = {
                "ruang-belajar": ebookCount > 0 ? `${ebookCount} e-book` : "E-book panduan",
                "ruang-ngonten": "8 tools AI",
                "ruang-riset": "4 platform riset",
                "ruang-automation": card.isActive === false ? "Segera hadir" : "3 platform otomasi",
              };
              return (
                <FolderCard3D
                  key={card.id}
                  card={card}
                  isAdmin={isAdmin}
                  isLoggedIn={isLoggedIn}
                  summaryText={summaryMap[card.id] || ""}
                />
              );
            })}
          </div>
        </section>

        {/* ==============================================================
            SECTION 4: # Panduan Utama — COMPACT TILTED LIME ACCENT CARD
           ============================================================== */}
        <section>
          <FrameSectionHeading label="Panduan" />
          <Link
            href="/cuan-faceless"
            prefetch={true}
            data-sel-item="true"
            className="group relative flex items-center justify-between gap-2.5 sm:gap-3.5 rounded-[15px] bg-[#DCE888] hover:bg-[#E4EF96] text-[#272D39] py-2.5 sm:py-3.5 px-3.5 sm:px-5 border-2 border-[#272D39] shadow-[4px_5px_0_#282E3B] hover:shadow-[5px_6px_0_#282E3B] -rotate-[1deg] hover:rotate-0 transition-all duration-200 cursor-pointer"
          >
            <div className="flex items-center gap-2.5 sm:gap-3 min-w-0 text-left">
              <div className="w-9 h-9 sm:w-10 sm:h-10 rounded-[10px] bg-[#272D39] flex items-center justify-center shrink-0">
                <Flame className="w-4 h-4 sm:w-[18px] sm:h-[18px] text-[#DCE888]" fill="currentColor" />
              </div>
              <div className="min-w-0">
                <div className="text-[13.5px] sm:text-[15.5px] font-extrabold tracking-tight leading-tight text-[#272D39]">
                  Strategi Faceless Creator
                </div>
                <div className="text-[clamp(10px,2.5vw,12px)] sm:text-[13px] font-medium text-[#272D39]/80 leading-tight mt-0.5 whitespace-nowrap">
                  Cuan dari produk digital lewat ngonten faceless
                </div>
              </div>
            </div>
            <ArrowUpRight className="w-4 h-4 shrink-0 text-[#272D39] opacity-85 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform" />
          </Link>
        </section>
        </div>
        <GuestSocialFooterContent />
      </div>
    </LockedViewportScrollContainer>
  );
}

export default function GuestHomeClient(props: {
  initialPricingConfig: any;
  initialCards?: HomepageCardConfig[];
  initialIsAdmin?: boolean;
  followerCount?: string;
  memberCount?: string;
  ebookCount?: number;
  userRole?: string;
  badgeName?: string;
  forceGuestMode?: boolean;
  isModeGuestParam?: boolean;
}) {
  return <GuestHomeContent {...props} />;
}
