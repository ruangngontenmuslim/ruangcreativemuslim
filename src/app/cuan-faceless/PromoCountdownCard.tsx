"use client";

import React, { useState, useEffect, useSyncExternalStore } from "react";
import { Flame } from "lucide-react";

const subscribeNoop = () => () => {};

const STORAGE_KEY = "cuan_faceless_promo_deadline_v4";
// Durasi awal 1 jam 56 menit 36 detik agar konsisten & berjalan evergreen loop
const INITIAL_DURATION_MS = (1 * 3600 + 56 * 60 + 36) * 1000;

function createFreshDeadline(): number {
  return Date.now() + INITIAL_DURATION_MS;
}

function getDeadline(): number {
  if (typeof window === "undefined") return Date.now() + INITIAL_DURATION_MS;
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (saved) {
      const val = parseInt(saved, 10);
      if (!isNaN(val) && val > Date.now()) {
        return val;
      }
    }
    const fresh = createFreshDeadline();
    localStorage.setItem(STORAGE_KEY, fresh.toString());
    return fresh;
  } catch {
    return Date.now() + INITIAL_DURATION_MS;
  }
}

function pad(num: number): string {
  return String(Math.max(0, num)).padStart(2, "0");
}

function FlipUnit({
  value,
  label,
  variant = "dark",
}: {
  value: string;
  label: string;
  variant?: "dark" | "lime";
}) {
  const [flipState, setFlipState] = useState({
    currValue: value,
    prevValue: value,
    flipKey: 0,
    isFlipping: false,
  });

  if (value !== flipState.currValue) {
    setFlipState({
      currValue: value,
      prevValue: flipState.currValue,
      flipKey: flipState.flipKey + 1,
      isFlipping: true,
    });
  }

  useEffect(() => {
    if (!flipState.isFlipping) return;
    const timer = setTimeout(() => {
      setFlipState((s) => ({
        ...s,
        isFlipping: false,
        prevValue: s.currValue,
      }));
    }, 540);
    return () => clearTimeout(timer);
  }, [flipState.isFlipping, flipState.flipKey]);

  const { currValue, prevValue, flipKey, isFlipping } = flipState;

  const isLime = variant === "lime";
  const topSurface = isLime
    ? "bg-gradient-to-b from-[#E4EF96] to-[#DCE888] text-[#272D39]"
    : "bg-gradient-to-b from-[#2F3746] to-[#272D39] text-[#FFFFFF]";
  const bottomSurface = isLime
    ? "bg-[#D3DF79] text-[#272D39]"
    : "bg-[#222833] text-[#FFFFFF]";
  const outerBorder = isLime
    ? "border-[#272D39] dark:border-[#0B0D11] shadow-[0_3px_0_#282E3B] dark:shadow-[0_3px_0_#000000]"
    : "border-[#272D39] dark:border-white/22 shadow-[0_3px_0_#191E27] dark:shadow-[0_3px_0_#000000]";
  const seamColor = isLime ? "bg-[#272D39]/25" : "bg-black/45";
  const digitClasses =
    "font-bold text-[21px] sm:text-[25px] leading-none tabular-nums tracking-tight";

  return (
    <div className="flex flex-col items-center">
      <div
        className={`cf-flip-unit relative w-[48px] h-[46px] sm:w-[56px] sm:h-[52px] rounded-[10px] border-[1.75px] overflow-hidden ${outerBorder}`}
      >
        {/* 1. Static Top Half (New Value) */}
        <div
          className={`absolute inset-x-0 top-0 h-1/2 overflow-hidden ${topSurface}`}
        >
          <span
            className={`absolute top-0 left-0 w-full h-[200%] flex items-center justify-center ${digitClasses}`}
          >
            {currValue}
          </span>
        </div>

        {/* 2. Static Bottom Half (Old Value while flipping, then New Value) */}
        <div
          className={`absolute inset-x-0 bottom-0 h-1/2 overflow-hidden ${bottomSurface}`}
        >
          <span
            className={`absolute -top-full left-0 w-full h-[200%] flex items-center justify-center ${digitClasses}`}
          >
            {isFlipping ? prevValue : currValue}
          </span>
        </div>

        {/* 3. Animated Top Flap (Old Value folding down) */}
        {isFlipping && (
          <div
            key={`top-${flipKey}`}
            className={`cf-flip-top absolute inset-x-0 top-0 h-1/2 overflow-hidden z-20 ${topSurface}`}
          >
            <span
              className={`absolute top-0 left-0 w-full h-[200%] flex items-center justify-center ${digitClasses}`}
            >
              {prevValue}
            </span>
          </div>
        )}

        {/* 4. Animated Bottom Flap (New Value unfolding down) */}
        {isFlipping && (
          <div
            key={`bot-${flipKey}`}
            className={`cf-flip-bottom absolute inset-x-0 bottom-0 h-1/2 overflow-hidden z-20 ${bottomSurface}`}
          >
            <span
              className={`absolute -top-full left-0 w-full h-[200%] flex items-center justify-center ${digitClasses}`}
            >
              {currValue}
            </span>
          </div>
        )}

        {/* Mechanical Split Seam Line */}
        <div
          className={`pointer-events-none absolute inset-x-0 top-1/2 -translate-y-1/2 h-[1.5px] z-30 ${seamColor}`}
        />
      </div>

      <span className="mt-1.5 text-[10px] sm:text-[11px] font-bold uppercase tracking-wider text-[#656565] dark:text-[#9CA3AF]">
        {label}
      </span>
    </div>
  );
}

export function PromoCountdownCard() {
  const mounted = useSyncExternalStore(
    subscribeNoop,
    () => true,
    () => false
  );
  const [timeLeft, setTimeLeft] = useState({
    hours: 1,
    minutes: 56,
    seconds: 36,
  });

  useEffect(() => {
    let deadline = getDeadline();

    const update = () => {
      let diff = deadline - Date.now();
      if (diff <= 0) {
        deadline = createFreshDeadline();
        try {
          localStorage.setItem(STORAGE_KEY, deadline.toString());
        } catch {
          // ignore
        }
        diff = INITIAL_DURATION_MS;
      }

      const totalSec = Math.floor(diff / 1000);
      const hours = Math.floor(totalSec / 3600);
      const minutes = Math.floor((totalSec % 3600) / 60);
      const seconds = totalSec % 60;
      setTimeLeft({ hours, minutes, seconds });
    };

    const raf = requestAnimationFrame(update);
    const interval = setInterval(update, 1000);
    return () => {
      cancelAnimationFrame(raf);
      clearInterval(interval);
    };
  }, []);

  const hoursStr = mounted ? pad(timeLeft.hours) : "01";
  const minutesStr = mounted ? pad(timeLeft.minutes) : "56";
  const secondsStr = mounted ? pad(timeLeft.seconds) : "36";

  return (
    <div
      className="cf-card cf-countdown-surface relative overflow-hidden w-full max-w-[440px] sm:max-w-[480px] mx-auto px-4 py-4 sm:py-4.5 flex flex-col items-center select-none"
    >
      {/* Compact Dark Header Pill dengan Ikon Api */}
      <div className="relative z-10 inline-flex items-center justify-center gap-1.5 px-3.5 py-1 rounded-[8px] bg-[#272D39] dark:bg-[#11151D] dark:border dark:border-white/15 text-[#FFFFFF] text-[11px] sm:text-[12px] font-bold uppercase tracking-wider mb-3 shadow-xs">
        <Flame className="w-3.5 h-3.5 text-[#FF6C6D] fill-[#FF6C6D] animate-pulse shrink-0" />
        <span>Promo berakhir dalam:</span>
      </div>

      {/* Proportional 3D Flip Clock Row (ukuran kompak selaras /tools-riset) */}
      <div className="relative z-10 flex items-start justify-center gap-2 sm:gap-2.5">
        <FlipUnit value={hoursStr} label="Jam" variant="dark" />

        <div className="h-[46px] sm:h-[52px] flex items-center justify-center">
          <span className="text-[20px] sm:text-[24px] font-bold text-[#272D39] dark:text-[#F8FAFC] leading-none -mt-0.5">
            :
          </span>
        </div>

        <FlipUnit value={minutesStr} label="Menit" variant="dark" />

        <div className="h-[46px] sm:h-[52px] flex items-center justify-center">
          <span className="text-[20px] sm:text-[24px] font-bold text-[#272D39] dark:text-[#F8FAFC] leading-none -mt-0.5">
            :
          </span>
        </div>

        <FlipUnit value={secondsStr} label="Detik" variant="lime" />
      </div>
    </div>
  );
}
