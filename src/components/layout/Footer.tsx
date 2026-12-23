"use client";

import Link from "next/link";
import { useTheme } from "next-themes";
import { Suspense, useCallback, useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";

function FooterSearchSync({
  onSync,
}: {
  onSync: (pricing: boolean, guest: boolean) => void;
}) {
  const searchParams = useSearchParams();
  useEffect(() => {
    onSync(
      searchParams?.get("pricing") === "true",
      searchParams?.get("mode") === "guest"
    );
  }, [searchParams, onSync]);
  return null;
}

export function GuestSocialFooterContent({
  forceLight = false,
}: {
  forceLight?: boolean;
}) {
  const linkClass = `font-bold flex items-center gap-1.5 text-[#272D39] hover:text-[#768D32] transition-colors${
    forceLight ? "" : " dark:text-white"
  }`;
  const legalLinkClass = `hover:text-[#272D39] transition-colors${
    forceLight ? "" : " dark:hover:text-white"
  }`;

  return (
    <footer className="w-full flex flex-col items-center justify-center mt-auto gap-2.5 shrink-0 px-4 pb-6 pt-2">
      <div
        className={`inline-flex items-center justify-center gap-4 sm:gap-5 rounded-[14px] bg-white border-[1.75px] border-[#272D39] px-5 py-2.5 shadow-[0_3px_0_#282E3B] text-xs${
          forceLight ? "" : " dark:bg-[#1C212B] dark:border-white/20"
        }`}
      >
        <a
          href="https://www.tiktok.com/@ruangcreativemuslim"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          <svg
            viewBox="0 0 24 24"
            fill="currentColor"
            aria-hidden="true"
            className="w-3.5 h-3.5 shrink-0"
          >
            <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3 15.28a6.34 6.34 0 0 0 10.82 4.48 6.3 6.3 0 0 0 1.86-4.48V8.42a8.18 8.18 0 0 0 4.77 1.52V6.49c-.31 0-.6.07-.86.2z" />
          </svg>
          <span>TikTok</span>
        </a>
        <span className={`text-[#272D39]/20${forceLight ? "" : " dark:text-white/15"}`}>
          |
        </span>
        <a
          href="https://www.instagram.com/ruangcreativemuslim/"
          target="_blank"
          rel="noopener noreferrer"
          className={linkClass}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="15"
            height="15"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-3.5 h-3.5 shrink-0"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>
          <span>Instagram</span>
        </a>
      </div>
      <div
        className={`flex flex-wrap items-center justify-center gap-2 text-[11px] font-medium text-[#6B6B6B]${
          forceLight ? "" : " dark:text-gray-400"
        }`}
      >
        <Link href="/kebijakan-privasi" className={legalLinkClass}>
          Kebijakan Privasi
        </Link>
        <span>•</span>
        <Link href="/syarat-ketentuan" className={legalLinkClass}>
          Syarat &amp; Ketentuan
        </Link>
      </div>
      <p
        className={`text-[11px] font-medium text-[#6B6B6B]${
          forceLight ? "" : " dark:text-gray-500"
        }`}
      >
        © 2026 @ruangcreativemuslim
      </p>
    </footer>
  );
}

export function Footer({ isLoggedIn = false }: { isLoggedIn?: boolean }) {
  const { theme } = useTheme();
  const { data: session, status } = useSession();
  const [mounted, setMounted] = useState(false);
  const [isHomePricing, setIsHomePricing] = useState(false);
  const [isHomeModeGuest, setIsHomeModeGuest] = useState(false);
  const pathname = usePathname();

  const handleSearchSync = useCallback((pricing: boolean, guest: boolean) => {
    setIsHomePricing(pricing);
    setIsHomeModeGuest(guest);
  }, []);

  useEffect(() => {
    setMounted(true);
  }, []);

  const isHomeRoute = pathname === "/" || pathname === "";
  const isAuthenticated = status === "loading" ? isLoggedIn : !!session?.user;
  const isDark = mounted ? theme === "dark" : true;

  useEffect(() => {
    if (!isHomeRoute || typeof window === "undefined") {
      setIsHomePricing(false);
      setIsHomeModeGuest(false);
      return;
    }
    const check = () => {
      const sp = new URLSearchParams(window.location.search);
      setIsHomePricing(sp.get("pricing") === "true");
      setIsHomeModeGuest(sp.get("mode") === "guest");
    };
    check();
    const onPricing = (e: any) => {
      if (typeof e.detail === "boolean") setIsHomePricing(e.detail);
    };
    window.addEventListener("pricing-change", onPricing);
    window.addEventListener("popstate", check);
    window.addEventListener("app-shallow-navigate", check);
    return () => {
      window.removeEventListener("pricing-change", onPricing);
      window.removeEventListener("popstate", check);
      window.removeEventListener("app-shallow-navigate", check);
    };
  }, [isHomeRoute]);

  const isStandaloneLandingPage =
    pathname === "/cuan-faceless" ||
    pathname?.startsWith("/cuan-faceless") ||
    pathname === "/tools-riset" ||
    pathname?.startsWith("/tools-riset") ||
    pathname === "/tools-ngonten" ||
    pathname?.startsWith("/tools-ngonten");
  if (isStandaloneLandingPage) return null;

  // Guest homepage renders GuestSocialFooterContent directly inside its rigid fixed scroll container
  if (isHomeRoute && !isHomePricing && (!isAuthenticated || isHomeModeGuest)) {
    return (
      <Suspense fallback={null}>
        <FooterSearchSync onSync={handleSearchSync} />
      </Suspense>
    );
  }

  return (
    <footer className="w-full flex flex-col items-center justify-center mt-auto gap-0.5 sm:gap-1 shrink-0 pt-1 pb-2 sm:pb-3 xl:pb-3">
      <Suspense fallback={null}>
        <FooterSearchSync onSync={handleSearchSync} />
      </Suspense>
      <div className="text-gray-500 text-xs flex items-center gap-2">
        Product by
        <a
          href="https://www.instagram.com/ruangcreativemuslim/"
          target="_blank"
          rel="noopener noreferrer"
          className={`font-bold flex items-center gap-1.5 hover:text-rn-accent transition-colors ml-1 ${isDark ? "text-white" : "text-gray-900"}`}
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            width="16"
            height="16"
            viewBox="0 0 24 24"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
            className="w-4 h-4"
          >
            <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
            <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
            <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
          </svg>{" "}
          ruangcreativemuslim
        </a>
      </div>
      <div className="text-gray-400 dark:text-gray-500 text-[11px] flex items-center gap-2">
        <Link
          href="/kebijakan-privasi"
          className="hover:underline hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          Kebijakan Privasi
        </Link>
        <span>•</span>
        <Link
          href="/syarat-ketentuan"
          className="hover:underline hover:text-gray-600 dark:hover:text-gray-300 transition-colors"
        >
          Syarat &amp; Ketentuan
        </Link>
      </div>
    </footer>
  );
}
