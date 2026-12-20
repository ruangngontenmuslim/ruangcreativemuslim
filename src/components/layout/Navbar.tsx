"use client";

import Link from "next/link";
import { User, BookOpen, Menu } from "lucide-react";
import { useEffect, useState } from "react";
import { usePathname, useSearchParams } from "next/navigation";
import { useSession } from "next-auth/react";
import { NavbarUserControls } from "./NavbarUserControls";

interface NavbarProps {
  followerCount?: string;
  memberCount?: string;
  userRole?: string;
  badgeName?: string;
  isLoggedIn?: boolean;
}

export function Navbar({
  followerCount = "154K",
  memberCount = "0",
  userRole = "USER",
  badgeName = "FREE",
  isLoggedIn = false,
}: NavbarProps) {
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const isPricingParam = searchParams?.get("pricing") === "true";
  const isModeGuest = searchParams?.get("mode") === "guest";
  const isAuthenticated = status === "loading" ? isLoggedIn : !!session?.user;
  const [isPricingModalOpen, setIsPricingModalOpen] = useState(isPricingParam);
  const [followers, setFollowers] = useState(followerCount);

  useEffect(() => {
    setIsPricingModalOpen(isPricingParam);
  }, [isPricingParam]);

  useEffect(() => {
    const handlePricing = (e: any) => {
      if (typeof e.detail === "boolean") {
        setIsPricingModalOpen(e.detail);
      }
    };
    window.addEventListener("pricing-change", handlePricing);
    return () => window.removeEventListener("pricing-change", handlePricing);
  }, []);

  const isHomeRoute = pathname === "/" || pathname === "";
  const isPricing = isHomeRoute && (isPricingParam || isPricingModalOpen);
  const hideForGuestHome = isHomeRoute && !isPricing && (!isAuthenticated || isModeGuest);
  const shouldHideNavbar =
    pathname === "/cuan-faceless" ||
    pathname?.startsWith("/cuan-faceless") ||
    pathname === "/tools-riset" ||
    pathname?.startsWith("/tools-riset") ||
    pathname === "/tools-ngonten" ||
    pathname?.startsWith("/tools-ngonten") ||
    hideForGuestHome;

  useEffect(() => {
    if (shouldHideNavbar) return;
    fetch("/api/instagram")
      .then((res) => res.json())
      .then((data) => {
        if (data.formatted) {
          setFollowers(data.formatted);
        } else if (data.followers) {
          const formatted = Math.floor(data.followers / 1000) + "K";
          setFollowers(formatted);
        }
      })
      .catch((err) => console.error("Error loading follower count:", err));
  }, [shouldHideNavbar]);

  // On guest homepage hub (!isPricing), the canvas-aligned Topbar renders inside GuestHomeClient.
  // When logged in (without ?mode=guest) or when Promo Pricing is opened, the standard Navbar renders cleanly.
  if (shouldHideNavbar) {
    return null;
  }

  const isWorkspace =
    pathname === "/" ||
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/ruang-ngonten") ||
    pathname?.startsWith("/ruang-belajar") ||
    pathname?.startsWith("/ruang-automation") ||
    pathname?.startsWith("/ruang-riset") ||
    pathname?.startsWith("/ruang-growing") ||
    pathname?.startsWith("/pengaturan") ||
    pathname?.startsWith("/bantuan") ||
    pathname?.startsWith("/feedback") ||
    pathname?.startsWith("/checkout") ||
    pathname?.startsWith("/login") ||
    pathname?.startsWith("/signup");

  const handleBrandClick = (e: React.MouseEvent) => {
    if (pathname === "/" || pathname === "") {
      e.preventDefault();
      const targetUrl = isModeGuest ? "/?mode=guest" : "/";
      window.history.pushState(null, "", targetUrl);
      window.dispatchEvent(new CustomEvent("pricing-change", { detail: false }));
      window.dispatchEvent(new Event("app-shallow-navigate"));
    }
  };

  return (
    <nav className="fixed w-full top-0 z-50 flex items-center justify-between px-3 sm:px-6 py-3 sm:py-4 transition-colors duration-300 backdrop-blur-md bg-gray-50/80 dark:bg-[#0A1128]/80">
      <div className="flex items-center shrink-0 gap-3">
        {isWorkspace && (
          <button
            onClick={() =>
              typeof window !== "undefined" &&
              window.dispatchEvent(new CustomEvent("open-tools-drawer"))
            }
            className="md:hidden p-1 -ml-1 text-gray-500 hover:text-gray-900 dark:text-gray-400 dark:hover:text-white transition-colors"
          >
            <Menu size={22} />
          </button>
        )}

        <Link
          href="/"
          prefetch={true}
          onClick={handleBrandClick}
          className="flex items-center gap-1.5 sm:gap-2.5 group"
        >
          <span className="font-bold font-heading text-lg tracking-tight whitespace-nowrap transition-colors duration-300 text-gray-900 dark:text-white group-hover:opacity-80">
            ruangcreativemuslim
          </span>
        </Link>
      </div>

      <div className="hidden md:flex absolute left-1/2 -translate-x-1/2 items-center gap-6 text-sm font-medium text-gray-400">
        <div className="flex items-center gap-1.5">
          <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
          <span className="text-emerald-500 font-bold uppercase tracking-wide">
            LIVE
          </span>
        </div>
        <div className="flex items-center gap-1.5">
          <User className="w-4 h-4 text-gray-400" />
          <span className="text-base font-extrabold tabular-nums transition-colors text-gray-900 dark:text-white">
            {followers}
          </span>
          <span className="text-sm font-medium text-gray-400">Follower</span>
        </div>
        <div className="flex items-center gap-1.5">
          <BookOpen className="w-4 h-4 text-gray-400" />
          <span className="text-base font-extrabold tabular-nums transition-colors text-gray-900 dark:text-white">
            {memberCount}
          </span>
          <span className="text-sm font-medium text-gray-400">Member</span>
        </div>
      </div>

      <NavbarUserControls userRole={userRole} badgeName={badgeName} />
    </nav>
  );
}
