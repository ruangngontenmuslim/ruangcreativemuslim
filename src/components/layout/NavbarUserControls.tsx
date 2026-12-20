"use client";

import React, { useEffect, useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import useSWR, { preload } from "swr";
import { usePathname } from "next/navigation";
import { signOut, useSession } from "next-auth/react";
import { useTheme } from "next-themes";
import { LogOut, Moon, Sun } from "lucide-react";
import { isAdminUser } from "@/lib/admin";
import { getDashboardDataAction } from "@/app/actions/dashboard";
import { getPengaturanDataAction } from "@/app/actions/pengaturan";
import { NotificationBell } from "./NotificationBell";

const handleHoverPrefetch = (href: string) => {
  if (href === "/dashboard") preload("dashboard", getDashboardDataAction);
  else if (href === "/pengaturan") preload("pengaturan", getPengaturanDataAction);
};

interface NavbarUserControlsProps {
  userRole?: string;
  badgeName?: string;
  compact?: boolean;
  hideThemeOnMobile?: boolean;
  forceGuestMode?: boolean;
  loginClassName?: string;
  onUpgradeClick?: (e: React.MouseEvent) => void;
}

/**
 * Shared notification bell, avatar menu, theme switcher, and login CTA
 * used across both the standard Navbar and the canvas-aligned /preview Topbar.
 */
export function NavbarUserControls({
  userRole = "USER",
  badgeName = "FREE",
  compact = false,
  hideThemeOnMobile = false,
  forceGuestMode = false,
  loginClassName,
  onUpgradeClick,
}: NavbarUserControlsProps) {
  const { theme, setTheme } = useTheme();
  const { data: session, status } = useSession();
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setIsDropdownOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const isDark = mounted ? theme === "dark" : false;
  const activeSession = forceGuestMode ? null : session;
  const { data: navStatus } = useSWR<{
    isLoggedIn?: boolean;
    userRole?: string;
    badgeName?: string;
  }>(
    activeSession?.user ? "/api/user/nav-status" : null,
    async (url: string) => {
      const res = await fetch(url);
      if (!res.ok) return {};
      return res.json();
    },
    { revalidateOnFocus: false, dedupingInterval: 60000 }
  );
  const resolvedUserRole = navStatus?.userRole || userRole;
  const resolvedBadgeName = navStatus?.badgeName || badgeName;
  const isAdmin = isAdminUser(
    activeSession?.user ? { email: activeSession.user.email, role: resolvedUserRole } : null
  );
  const isPro = resolvedBadgeName !== "FREE";

  const handleUpgrade = (e: React.MouseEvent) => {
    setIsDropdownOpen(false);
    if (onUpgradeClick) {
      onUpgradeClick(e);
      return;
    }
    if (pathname === "/" || pathname === "") {
      e.preventDefault();
      window.history.pushState(null, "", "/?pricing=true");
      window.dispatchEvent(new CustomEvent("pricing-change", { detail: true }));
      window.dispatchEvent(new Event("app-shallow-navigate"));
    }
  };

  return (
    <div className={`flex items-center ${compact ? "gap-1 sm:gap-1.5" : "gap-3 sm:gap-4"} shrink-0`}>
      {!activeSession && (forceGuestMode || status !== "loading") && (
        <button
          type="button"
          onClick={() => setTheme(isDark ? "light" : "dark")}
          aria-label="Ganti Tema"
          className={
            compact
              ? `${hideThemeOnMobile ? "hidden sm:inline-flex" : "inline-flex"} p-1 rounded-md text-[#6B6B6B] hover:text-[#1E1E1E] dark:text-gray-400 dark:hover:text-white transition-colors cursor-pointer`
              : "text-gray-400 hover:text-rn-accent transition-colors cursor-pointer"
          }
        >
          {isDark ? (
            <Sun className={compact ? "w-3.5 h-3.5" : "w-5 h-5"} />
          ) : (
            <Moon className={compact ? "w-3.5 h-3.5" : "w-5 h-5"} />
          )}
        </button>
      )}

      {!forceGuestMode && status === "loading" ? (
        <div
          className={`${
            compact ? "w-14 h-7" : "w-20 h-8"
          } bg-gray-700/20 rounded-full animate-pulse`}
        />
      ) : activeSession ? (
        <div className={`flex items-center ${compact ? "gap-1.5" : "gap-2 sm:gap-3"} shrink-0`}>
          <NotificationBell isAdmin={isAdmin} />

          <div className="relative shrink-0" ref={dropdownRef}>
            <div
              className="cursor-pointer"
              onClick={() => setIsDropdownOpen(!isDropdownOpen)}
            >
              {activeSession.user?.image ? (
                <Image
                  src={activeSession.user.image}
                  alt="Profile"
                  width={36}
                  height={36}
                  className={`${
                    compact ? "w-6 h-6 sm:w-7 sm:h-7" : "w-7 h-7 sm:w-9 sm:h-9"
                  } rounded-full ring-2 transition-colors ${
                    isAdmin
                      ? "ring-orange-500 ring-offset-1 sm:ring-offset-2 ring-offset-gray-50 dark:ring-offset-[#0A1128]"
                      : isPro
                        ? "ring-emerald-500 ring-offset-1 sm:ring-offset-2 ring-offset-gray-50 dark:ring-offset-[#0A1128]"
                        : "ring-gray-300 dark:ring-gray-700/50"
                  }`}
                />
              ) : (
                <div
                  className={`${
                    compact
                      ? "w-6 h-6 sm:w-7 sm:h-7 text-[10px]"
                      : "w-7 h-7 sm:w-9 sm:h-9 text-[10px] sm:text-sm"
                  } rounded-full bg-gray-600 flex items-center justify-center text-white font-bold ring-2 transition-colors ${
                    isAdmin
                      ? "ring-orange-500 ring-offset-1 sm:ring-offset-2 ring-offset-gray-50 dark:ring-offset-[#0A1128]"
                      : isPro
                        ? "ring-emerald-500 ring-offset-1 sm:ring-offset-2 ring-offset-gray-50 dark:ring-offset-[#0A1128]"
                        : "ring-gray-300 dark:ring-gray-700/50"
                  }`}
                >
                  {activeSession.user?.name?.charAt(0) || "U"}
                </div>
              )}
            </div>

            <div
              className={`absolute right-0 mt-2 w-60 bg-white dark:bg-[#141B31] border border-gray-200 dark:border-[#2C3246] rounded-xl shadow-xl transition-all duration-200 overflow-hidden z-50 ${
                isDropdownOpen
                  ? "opacity-100 visible translate-y-0"
                  : "opacity-0 invisible -translate-y-2"
              }`}
            >
              <div className="p-3.5 border-b border-gray-200 dark:border-[#2C3246] text-left">
                <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                  {activeSession.user?.name || "Pengguna"}
                </p>
                <p className="text-xs text-gray-500 dark:text-gray-400 truncate mb-2">
                  {activeSession.user?.email}
                </p>

                <div className="flex items-center gap-2">
                  <span
                    className={`inline-flex items-center px-2 py-0.5 rounded-md text-[10px] font-bold uppercase tracking-wider border ${
                      isAdmin
                        ? "bg-orange-500/15 text-orange-600 dark:text-orange-400 border-orange-500/30"
                        : isPro
                          ? "bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/30"
                          : "bg-gray-100 dark:bg-[#1a223a] text-gray-600 dark:text-gray-400 border-gray-200 dark:border-gray-700"
                    }`}
                  >
                    {isAdmin ? "ADMIN" : resolvedBadgeName}
                  </span>

                  {!isPro && !isAdmin && (
                    <Link
                      href="/?pricing=true"
                      prefetch={true}
                      onClick={handleUpgrade}
                      className="text-[11px] font-bold text-orange-500 hover:text-orange-600 hover:underline"
                    >
                      Upgrade Pro →
                    </Link>
                  )}
                </div>
              </div>
              <div className="py-1 text-left">
                {isAdmin && (
                  <Link
                    prefetch={true}
                    onClick={() => setIsDropdownOpen(false)}
                    onMouseEnter={() => handleHoverPrefetch("/dashboard")}
                    onTouchStart={() => handleHoverPrefetch("/dashboard")}
                    href="/dashboard"
                    className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white transition-colors"
                  >
                    Dashboard
                  </Link>
                )}
                <Link
                  prefetch={true}
                  onClick={() => setIsDropdownOpen(false)}
                  onMouseEnter={() => handleHoverPrefetch("/pengaturan")}
                  onTouchStart={() => handleHoverPrefetch("/pengaturan")}
                  href="/pengaturan"
                  className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  Pengaturan
                </Link>
                <Link
                  prefetch={true}
                  onClick={() => setIsDropdownOpen(false)}
                  href="/bantuan"
                  className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  Bantuan
                </Link>
                <Link
                  prefetch={true}
                  onClick={() => setIsDropdownOpen(false)}
                  href="/feedback"
                  className="flex items-center gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-white/5 hover:text-gray-900 dark:hover:text-white transition-colors"
                >
                  Feedback
                </Link>
                <button
                  type="button"
                  onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                  className="w-full flex items-center justify-start gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1f2947] hover:text-gray-900 dark:hover:text-white transition-colors text-left"
                >
                  {mounted && theme === "dark" ? (
                    <Sun className="w-4 h-4" />
                  ) : (
                    <Moon className="w-4 h-4" />
                  )}
                  {mounted && theme === "dark" ? "Light mode" : "Dark mode"}
                </button>
              </div>
              <div className="py-1 border-t border-gray-200 dark:border-[#2C3246]">
                <button
                  type="button"
                  onClick={() => signOut({ callbackUrl: "/" })}
                  className="w-full flex items-center justify-start gap-2 px-4 py-2 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-[#1f2947] hover:text-gray-900 dark:hover:text-white transition-colors text-left"
                >
                  <LogOut className="w-4 h-4" />
                  Sign out
                </button>
              </div>
            </div>
          </div>
        </div>
      ) : (
        <Link
          href="/login"
          className={
            loginClassName ||
            "px-4 py-1.5 sm:px-5 sm:py-2 rounded-lg sm:rounded-xl font-bold text-sm transition-all bg-orange-500 text-white hover:bg-orange-600 shadow-sm"
          }
        >
          Login
        </Link>
      )}
    </div>
  );
}
