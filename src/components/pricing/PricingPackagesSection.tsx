"use client";

import React from "react";
import Link from "next/link";
import { preload } from "swr";
import { Check, Flame } from "lucide-react";
import { PRICING_CATEGORIES, PricingCategoryKey } from "@/lib/pricing-packages";
import { getCheckoutDetailsAction } from "@/app/actions/checkout";

interface PricingPackagesSectionProps {
  promoText: string;
  pricingConfig: any;
  selectedPricingCategory: PricingCategoryKey;
  onSelectCategory: (cat: PricingCategoryKey) => void;
  onClosePricing: () => void;
}

/**
 * Shared original Pricing & Promo package view so both / and /preview?pricing=true
 * keep identical layout, colors, checkout preloading, and admin pricing configuration.
 */
export function PricingPackagesSection({
  promoText,
  pricingConfig,
  selectedPricingCategory,
  onSelectCategory,
  onClosePricing,
}: PricingPackagesSectionProps) {
  const activePackages = (pricingConfig.categoryOrder?.[selectedPricingCategory] || [])
    .map((id: string) => pricingConfig.packages?.[id] || pricingConfig[id])
    .filter((item: any) => item && item.isActive !== false);

  const containerConfig =
    activePackages.length === 1
      ? "grid-cols-1 max-w-[330px]"
      : activePackages.length === 2
      ? "grid-cols-1 sm:grid-cols-2 max-w-[680px]"
      : "grid-cols-1 md:grid-cols-3 max-w-[1030px]";

  return (
    <div className="flex-1 flex flex-col items-center justify-center p-3 md:p-4 xl:px-6 text-center max-w-6xl mx-auto w-full py-4 md:py-6 animate-in fade-in zoom-in duration-300">
      <button
        onClick={onClosePricing}
        className="group inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold border border-amber-500/30 bg-amber-500/5 text-amber-600 dark:text-amber-400 hover:bg-amber-500/10 transition-colors mb-3 cursor-pointer"
      >
        <span className="mr-0.5 text-sm leading-none transition-transform duration-200 group-hover:-translate-x-0.5">
          &lsaquo;
        </span>{" "}
        {promoText}{" "}
        <Flame className="w-3.5 h-3.5 text-amber-500" fill="currentColor" />
      </button>

      <h1 className="text-xl md:text-2xl xl:text-3xl font-extrabold font-heading mb-1 tracking-tight transition-colors duration-300 text-gray-900 dark:text-[#F3F4F6]">
        Pilih paket kamu
      </h1>
      <p className="text-xs md:text-sm mb-4 transition-colors duration-300 text-gray-600 dark:text-[#9CA3AF]">
        Ambil kesempatan mumpung lagi diskon besar-besaran. Sekali bayar!
      </p>

      {/* Centered Segmented Control Tab Switcher */}
      <div className="flex justify-center mb-8 max-w-full">
        <div className="inline-flex items-center gap-1 p-1.5 rounded-2xl bg-gray-100/90 dark:bg-[#0A1128] border border-gray-200 dark:border-white/10 shadow-inner overflow-x-auto max-w-full scrollbar-hide">
          {PRICING_CATEGORIES.map((cat) => {
            const isSelected = selectedPricingCategory === cat.id;
            const activeCount = (pricingConfig.categoryOrder?.[cat.id] || [])
              .map((id: string) => pricingConfig.packages?.[id] || pricingConfig[id])
              .filter((p: any) => p && p.isActive !== false).length;

            if (activeCount === 0) return null;

            return (
              <button
                key={cat.id}
                type="button"
                onClick={() => onSelectCategory(cat.id)}
                className={`px-4 sm:px-5 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer whitespace-nowrap ${
                  isSelected
                    ? "bg-white text-gray-900 dark:bg-[#1E2746] dark:text-white shadow-sm border border-gray-200/80 dark:border-[#3E4766]"
                    : "text-gray-500 dark:text-gray-400 hover:text-gray-900 dark:hover:text-white hover:bg-gray-200/50 dark:hover:bg-white/5"
                }`}
              >
                {cat.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Dynamic Active Packages Grid */}
      <div className={`grid ${containerConfig} gap-5 w-full mx-auto text-left`}>
        {activePackages.map((pkgData: any) => {
          const isSpecial =
            pkgData.highlightText && pkgData.highlightText.trim() !== "";
          const formatK = (p: number) =>
            p >= 1000 ? p / 1000 + "k" : p.toString();

          return (
            <div
              key={pkgData.id}
              className={`w-full border-2 rounded-2xl p-6 flex flex-col justify-between relative transition-all duration-300 ${
                isSpecial
                  ? "border-orange-500 bg-white dark:bg-[#141B31] shadow-xl shadow-orange-500/10"
                  : "bg-white border-gray-200 dark:bg-[#141B31] dark:border-[#2C3246] hover:border-gray-300 dark:hover:border-orange-500/40"
              }`}
            >
              <div>
                {isSpecial && (
                  <div className="absolute -top-3 left-1/2 -translate-x-1/2 bg-orange-500 text-white text-[9px] font-bold px-2.5 py-0.5 rounded-full uppercase tracking-widest whitespace-nowrap shadow-sm">
                    {pkgData.highlightText}
                  </div>
                )}

                <h3 className="font-bold text-base xl:text-lg font-heading mb-1 transition-colors duration-300 text-gray-900 dark:text-[#F3F4F6] leading-tight">
                  {pkgData.name}
                </h3>
                <p className="text-xs xl:text-[13px] mb-3 transition-colors duration-300 text-gray-600 dark:text-[#9CA3AF] line-clamp-2 leading-relaxed">
                  {pkgData.desc}
                </p>

                <div className="flex items-baseline gap-1 mb-0.5">
                  <span className="text-2xl xl:text-3xl font-black transition-colors duration-300 text-gray-900 dark:text-[#F3F4F6] leading-tight">
                    Rp {formatK(pkgData.price)}
                  </span>
                  {pkgData.periodLabel && (
                    <span className="text-xs text-gray-400 font-semibold">
                      {pkgData.periodLabel}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 mb-1">
                  <span className="text-xs transition-colors duration-300 text-gray-400 dark:text-[#9CA3AF]/60">
                    Total{" "}
                    <span className="line-through">
                      Rp {pkgData.originalPrice?.toLocaleString("id-ID")}
                    </span>
                  </span>
                  {pkgData.discountLabel && (
                    <span className="inline-block bg-red-500/15 text-red-500 text-[10px] font-black px-1.5 py-0.5 rounded uppercase tracking-wider">
                      {pkgData.discountLabel}
                    </span>
                  )}
                </div>

                {pkgData.subBillingText && (
                  <p className="text-[11px] text-orange-600 dark:text-orange-400 font-semibold mb-2">
                    {pkgData.subBillingText}
                  </p>
                )}

                <div className="mt-3">
                  <ul className="space-y-2 xl:space-y-2.5 text-xs xl:text-[13px] transition-colors duration-300 text-gray-700 dark:text-[#D1D5DB]">
                    {pkgData.features.map((f: string, i: number) => (
                      <li key={i} className="flex gap-2 items-start leading-snug">
                        <Check className="w-4 h-4 text-orange-500 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{f}</span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>

              <Link
                prefetch={true}
                href={`/checkout?type=${pkgData.id}`}
                onMouseEnter={() => {
                  preload(["checkout", pkgData.id, undefined], () =>
                    getCheckoutDetailsAction(pkgData.id, undefined)
                  );
                }}
                onTouchStart={() => {
                  preload(["checkout", pkgData.id, undefined], () =>
                    getCheckoutDetailsAction(pkgData.id, undefined)
                  );
                }}
                className={`w-full mt-6 block text-center font-bold text-xs xl:text-sm py-3 rounded-xl transition-all ${
                  isSpecial
                    ? "bg-orange-500 text-white font-bold hover:bg-orange-600 shadow-[0_0_20px_rgba(249,115,22,0.25)]"
                    : "bg-gray-900 hover:bg-orange-500 hover:text-white text-white dark:bg-[#2C3246] dark:hover:bg-orange-500 dark:hover:text-white dark:text-white"
                }`}
              >
                Pilih {pkgData.name}
              </Link>
            </div>
          );
        })}
      </div>
    </div>
  );
}
