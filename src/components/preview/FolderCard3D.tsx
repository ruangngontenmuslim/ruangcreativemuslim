"use client";

import React from "react";
import Link from "next/link";
import { preload } from "swr";
import { BookOpen, Bot, Calendar, FileText, LineChart, Search, Sparkles } from "lucide-react";
import { getRuangBelajarDataAction } from "@/app/actions/ruangBelajar";
import { getInstagramAutomationDataAction } from "@/app/actions/instagramAutomation";
import { HomepageCardConfig } from "@/lib/homepage-cards";

interface FolderPalette {
  tab: string;
  body: string;
  bodyGradient: string;
  border: string;
  accent: string;
}

const FOLDER_PALETTES: Record<string, FolderPalette> = {
  "ruang-belajar": {
    tab: "#085A9E",
    body: "#0A78C8",
    bodyGradient: "linear-gradient(180deg, #1186DC 0%, #0A70BE 100%)",
    border: "rgba(255,255,255,0.22)",
    accent: "#0A78C8",
  },
  "ruang-ngonten": {
    tab: "#6B2BBF",
    body: "#8638E5",
    bodyGradient: "linear-gradient(180deg, #9147EC 0%, #7C2FD9 100%)",
    border: "rgba(255,255,255,0.22)",
    accent: "#8638E5",
  },
  "ruang-riset": {
    tab: "#086B37",
    body: "#0A8A47",
    bodyGradient: "linear-gradient(180deg, #0E9A50 0%, #097A3E 100%)",
    border: "rgba(255,255,255,0.22)",
    accent: "#0A8A47",
  },
  "ruang-automation": {
    tab: "#A82E16",
    body: "#D33A1C",
    bodyGradient: "linear-gradient(180deg, #DF4527 0%, #BD3116 100%)",
    border: "rgba(255,255,255,0.22)",
    accent: "#D33A1C",
  },
};

const DISABLED_PALETTE: FolderPalette = {
  tab: "#525866",
  body: "#687082",
  bodyGradient: "linear-gradient(180deg, #757D8F 0%, #5D6475 100%)",
  border: "rgba(255,255,255,0.16)",
  accent: "#687082",
};

function renderPeekingCards(cardId: string, dimmed: boolean) {
  const iconCls = dimmed ? "text-gray-400" : "text-[#1E1E1E]";

  if (cardId === "ruang-belajar") {
    return (
      <>
        <div className="pv-folder-mini-card pv-mini-1 rounded-[7px] bg-white border border-black/10 shadow-sm flex flex-col items-center justify-center p-1 -rotate-[5deg] translate-y-[4px]">
          <BookOpen className={`w-4 h-4 ${dimmed ? iconCls : "text-[#0A78C8]"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-gray-200 mt-1.5" />
        </div>
        <div className="pv-folder-mini-card pv-mini-2 rounded-[7px] bg-white border border-black/10 shadow-md flex flex-col items-center justify-center p-1 z-[1]">
          <FileText className={`w-4 h-4 ${dimmed ? iconCls : "text-[#085A9E]"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-blue-100 mt-1.5" />
        </div>
        <div className="pv-folder-mini-card pv-mini-3 rounded-[7px] bg-white border border-black/10 shadow-sm flex flex-col items-center justify-center p-1 rotate-[6deg] translate-y-[4px]">
          <Sparkles className={`w-4 h-4 ${dimmed ? iconCls : "text-amber-500"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-gray-200 mt-1.5" />
        </div>
      </>
    );
  }

  if (cardId === "ruang-ngonten") {
    return (
      <>
        <div className="pv-folder-mini-card pv-mini-1 rounded-[7px] bg-white border border-black/10 shadow-sm flex flex-col items-center justify-center p-1 -rotate-[5deg] translate-y-[4px]">
          <Sparkles className={`w-4 h-4 ${dimmed ? iconCls : "text-[#8638E5]"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-purple-100 mt-1.5" />
        </div>
        <div className="pv-folder-mini-card pv-mini-2 rounded-[7px] bg-white border border-black/10 shadow-md flex flex-col items-center justify-center p-1 z-[1]">
          <Calendar className={`w-4 h-4 ${dimmed ? iconCls : "text-[#6B2BBF]"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-purple-200 mt-1.5" />
        </div>
        <div className="pv-folder-mini-card pv-mini-3 rounded-[7px] bg-white border border-black/10 shadow-sm flex flex-col items-center justify-center p-1 rotate-[6deg] translate-y-[4px]">
          <FileText className={`w-4 h-4 ${dimmed ? iconCls : "text-violet-500"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-gray-200 mt-1.5" />
        </div>
      </>
    );
  }

  if (cardId === "ruang-riset") {
    return (
      <>
        <div className="pv-folder-mini-card pv-mini-1 rounded-[7px] bg-white border border-black/10 shadow-sm flex flex-col items-center justify-center p-1 -rotate-[5deg] translate-y-[4px]">
          <Search className={`w-4 h-4 ${dimmed ? iconCls : "text-[#0A8A47]"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-emerald-100 mt-1.5" />
        </div>
        <div className="pv-folder-mini-card pv-mini-2 rounded-[7px] bg-white border border-black/10 shadow-md flex flex-col items-center justify-center p-1 z-[1]">
          <LineChart className={`w-4 h-4 ${dimmed ? iconCls : "text-emerald-600"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-emerald-200 mt-1.5" />
        </div>
        <div className="pv-folder-mini-card pv-mini-3 rounded-[7px] bg-white border border-black/10 shadow-sm flex flex-col items-center justify-center p-1 rotate-[6deg] translate-y-[4px]">
          <Sparkles className={`w-4 h-4 ${dimmed ? iconCls : "text-teal-600"}`} />
          <div className="pv-folder-mini-bar rounded-full bg-gray-200 mt-1.5" />
        </div>
      </>
    );
  }

  return (
    <>
      <div className="pv-folder-mini-card pv-mini-1 rounded-[7px] bg-white border border-black/10 shadow-sm flex flex-col items-center justify-center p-1 -rotate-[5deg] translate-y-[4px]">
        <Bot className={`w-4 h-4 ${dimmed ? iconCls : "text-[#D33A1C]"}`} />
        <div className="pv-folder-mini-bar rounded-full bg-gray-200 mt-1.5" />
      </div>
      <div className="pv-folder-mini-card pv-mini-2 rounded-[7px] bg-white border border-black/10 shadow-md flex flex-col items-center justify-center p-1 z-[1]">
        <Sparkles className={`w-4 h-4 ${dimmed ? iconCls : "text-orange-500"}`} />
        <div className="pv-folder-mini-bar rounded-full bg-gray-200 mt-1.5" />
      </div>
      <div className="pv-folder-mini-card pv-mini-3 rounded-[7px] bg-white border border-black/10 shadow-sm flex flex-col items-center justify-center p-1 rotate-[6deg] translate-y-[4px]">
        <FileText className={`w-4 h-4 ${dimmed ? iconCls : "text-rose-500"}`} />
        <div className="pv-folder-mini-bar rounded-full bg-gray-200 mt-1.5" />
      </div>
    </>
  );
}

interface FolderCard3DProps {
  card: HomepageCardConfig;
  isAdmin: boolean;
  isLoggedIn: boolean;
  summaryText: string;
}

/**
 * Skeuomorphic 3D folder card matching dmvtkn's clean folder grid while preserving
 * real Ruang Ngonten navigation, SWR preloading, and admin/public disable rules.
 */
export function FolderCard3D({
  card,
  isAdmin,
  isLoggedIn,
  summaryText,
}: FolderCard3DProps) {
  const isDisabledForPublic = card.isActive === false;
  const isPublicLocked = isDisabledForPublic && !isAdmin;
  const isAdminPreviewLocked = isDisabledForPublic && isAdmin;

  const palette = isDisabledForPublic
    ? DISABLED_PALETTE
    : FOLDER_PALETTES[card.id] || FOLDER_PALETTES["ruang-belajar"];

  const handlePrefetch = () => {
    if (!isLoggedIn) return;
    if (card.href === "/ruang-belajar") {
      preload("ruangBelajar", getRuangBelajarDataAction);
    } else if (card.href === "/ruang-automation") {
      preload("instagramAutomation", getInstagramAutomationDataAction);
    }
  };

  const innerContent = (
    <div className="pv-folder pv-folder-stage relative w-full pt-5 sm:pt-7 select-none">
      {/* Top Folder Back Tab */}
      <div
        style={{ backgroundColor: palette.tab }}
        className="relative h-[24px] sm:h-[28px] w-[48%] sm:w-[46%] rounded-t-[10px] sm:rounded-t-[12px] shadow-xs"
      />

      {/* Folder Back Pocket + Peeking Mini Cards */}
      <div
        style={{ backgroundColor: palette.tab }}
        className="relative -mt-[2px] h-[26px] sm:h-[32px] w-full rounded-tr-[14px] sm:rounded-tr-[16px]"
      >
        <div className="absolute inset-x-3 -top-[22px] sm:-top-[34px] flex items-end justify-center gap-1 sm:gap-[7px] pointer-events-none">
          {renderPeekingCards(card.id, isDisabledForPublic)}
        </div>
      </div>

      {/* Top-Right Status Badge */}
      {isAdminPreviewLocked ? (
        <span className="absolute top-[6px] sm:top-[8px] right-2 sm:right-2.5 z-20 rounded-full px-2 sm:px-2.5 py-[3px] sm:py-[4px] text-[8.5px] sm:text-[9.5px] font-extrabold uppercase tracking-wider bg-[#FFE7A0] text-[#5E4200] border border-[#EAB308]/40 shadow-xs">
          NONAKTIF (ADMIN)
        </span>
      ) : (
        card.showBadge &&
        card.badgeText && (
          <span
            className={`absolute top-[6px] sm:top-[8px] right-2 sm:right-2.5 z-20 rounded-full px-2 sm:px-2.5 py-[3px] sm:py-[4px] text-[8.5px] sm:text-[9.5px] font-extrabold uppercase tracking-wider shadow-xs ${
              isPublicLocked
                ? "bg-gray-200 text-gray-600"
                : "bg-[#FFC31A] text-[#1E1E1E]"
            }`}
          >
            {card.badgeText}
          </span>
        )
      )}

      {/* Front Folder Flap (680px proportional height + crisp single-line titles) */}
      <div
        style={{
          background: palette.bodyGradient,
          borderColor: palette.border,
        }}
        className="pv-folder-flap relative z-10 -mt-[12px] min-h-[112px] sm:min-h-[176px] rounded-[14px] sm:rounded-[16px] border px-3 sm:px-[22px] pt-4 sm:pt-[22px] pb-3.5 sm:pb-[24px] flex flex-col justify-end text-left text-white shadow-[0_12px_24px_-8px_rgba(0,0,0,0.28)]"
      >
        <div className="flex items-center justify-between gap-1">
          <h3 className="text-[clamp(11.5px,3.1vw,15.5px)] sm:text-[18px] font-extrabold tracking-[-0.025em] sm:tracking-tight leading-snug whitespace-nowrap">
            {card.title}
          </h3>
          {!isPublicLocked && (
            <span className="text-xs sm:text-[15px] opacity-85 font-bold transition-transform duration-200 group-hover:translate-x-0.5 shrink-0">
              →
            </span>
          )}
        </div>
        <p className="mt-1 sm:mt-1.5 text-[11px] sm:text-[13.5px] font-medium leading-snug text-white/85 truncate">
          {summaryText}
        </p>
      </div>
    </div>
  );

  if (isPublicLocked) {
    return (
      <div
        data-sel-item="true"
        title={`${card.title} (Segera Hadir)`}
        className="group relative opacity-70 cursor-not-allowed"
      >
        {innerContent}
      </div>
    );
  }

  return (
    <Link
      href={card.href}
      prefetch={isLoggedIn}
      draggable={false}
      data-sel-item="true"
      onMouseEnter={handlePrefetch}
      onTouchStart={handlePrefetch}
      title={
        isAdminPreviewLocked
          ? `${card.title} (Nonaktif untuk publik - Akses Admin aktif)`
          : card.title
      }
      className={`group relative block cursor-pointer focus:outline-none ${
        isAdminPreviewLocked ? "opacity-80 hover:opacity-100 transition-opacity" : ""
      }`}
    >
      {innerContent}
    </Link>
  );
}
