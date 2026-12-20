import { unstable_cache } from "next/cache";
import prisma from "@/lib/prisma";

export interface ValueBreakdownItem {
  title: string;
  value: number;
}

export interface PlrValueBreakdown {
  bonusItems: ValueBreakdownItem[];
  totalBonus: number;
  mainItem: ValueBreakdownItem;
  totalValue: number;
  discountLabel: string;
}

const PRIVATE_MENTORING_ITEM: ValueBreakdownItem = {
  title: "Bimbingan Private 1-on-1 (Lifetime)",
  value: 499000,
};

const FALLBACK_PRODUCTS = [
  { id: "cmuqqua0a0005o9tbdeqcm35t", title: "Ruang Ngonten Faceless", price: 99000, originalPrice: 300000 },
  { id: "cmvsxtdi60000jv07wi778xxo", title: "Teknik Cepat Bikin Konten", price: 69000, originalPrice: 99000 },
  { id: "cmvsy7ydk0004kx087r732t40", title: "Rahasia Ngonten Viral", price: 89000, originalPrice: 149000 },
  { id: "cmvsywf7l0000jn08p9g0ybpz", title: "Rekomendasi Tools Editing", price: 69000, originalPrice: 99000 },
  { id: "cmvsz4zzb0000l9072eatzgje", title: "1000 Contekan Hook", price: 89000, originalPrice: 129000 },
  { id: "cmvsyoz7w0000kz08hvlhq1yl", title: "Tutorial Foto Jadi Kartun", price: 89000, originalPrice: 129000 },
  { id: "cmvszbcs10009kx08adj6d1yv", title: "Template Design Produk", price: 99000, originalPrice: 147000 },
  { id: "cmvszs2z50000jn079paswjp9", title: "8 Juta Produk Siap Jual", price: 99000, originalPrice: 800000 },
  { id: "cmuqusk4d0003o90ksi69tatc", title: "30 Day Creator Challenge", price: 99000, originalPrice: 200000 },
  { id: "cmw1v2wzp0000l908lqhkgtr0", title: "Faceless Style Master", price: 49000, originalPrice: 69000 },
  { id: "cmvt0xxzn0000l4076a43fuuf", title: "Magic Voice (Text to Voice Over)", price: 99000, originalPrice: 179000 },
  { id: "cmvtjpctc0002js08q3kdfvzu", title: "Video Footage Siap Pakai", price: 49000, originalPrice: 69000 },
  { id: "cmx1t1j680000jp084hsfpang", title: "Motion Video Faceless", price: 129000, originalPrice: 299000 },
];

const PREFERRED_ORDER_KEYWORDS = [
  "teknik cepat",
  "rahasia ngonten",
  "rekomendasi",
  "hook",
  "kartun",
  "template design",
  "8 juta",
  "30 day",
  "faceless style",
  "magic voice",
  "voice over",
  "video footage",
  "motion video",
];

function cleanProductDisplayTitle(rawTitle: string): string {
  const trimmed = rawTitle.trim();
  if (/30\s*day\s*creator\s*challange/i.test(trimmed)) {
    return trimmed.replace(/challange/i, "Challenge");
  }
  if (/^magic\s*voice$/i.test(trimmed)) {
    return "Magic Voice (Text to Voice Over)";
  }
  return trimmed;
}

function resolveProductNormalValue(prod: {
  price: number;
  originalPrice?: number | null;
}): number {
  const raw =
    prod.originalPrice && prod.originalPrice > prod.price
      ? prod.originalPrice
      : prod.price;
  if (!raw || raw <= 0) return 0;
  // Bulatkan rapi ke kelipatan 1.000 bila ada angka ganjil di DB (misal 128.944 -> 129.000)
  return raw % 1000 !== 0 ? Math.round(raw / 1000) * 1000 : raw;
}

function getOrderWeight(title: string): number {
  const lower = title.toLowerCase();
  const idx = PREFERRED_ORDER_KEYWORDS.findIndex((kw) => lower.includes(kw));
  return idx === -1 ? 999 : idx;
}

const getCachedBundledPlrProducts = unstable_cache(
  async (sortedIdsKey: string) => {
    const ids = sortedIdsKey ? sortedIdsKey.split(",").filter(Boolean) : [];
    if (ids.length === 0) return [];
    return prisma.digitalProduct.findMany({
      where: { id: { in: ids }, isActive: true },
      select: { id: true, title: true, price: true, originalPrice: true },
    });
  },
  ["cuan-faceless-plr-products"],
  { revalidate: 3600, tags: ["ebook-catalog", "pricing-packages"] }
);

export async function getPlrValueBreakdown(
  bundledProductIds: string[] | undefined,
  plrPrice: number,
  pricelistDiscountLabel?: string
): Promise<PlrValueBreakdown> {
  let dbProducts: Array<{
    id: string;
    title: string;
    price: number;
    originalPrice: number | null;
  }> = [];

  try {
    if (Array.isArray(bundledProductIds) && bundledProductIds.length > 0) {
      const sortedIdsKey = [...bundledProductIds].sort().join(",");
      dbProducts = await getCachedBundledPlrProducts(sortedIdsKey);
    }
  } catch {
    dbProducts = [];
  }

  const sourceProducts = dbProducts.length > 0 ? dbProducts : FALLBACK_PRODUCTS;

  const isMainEbook = (p: { id: string; title: string }) =>
    p.id === "cmuqqua0a0005o9tbdeqcm35t" ||
    /ruang\s*ngonten\s*faceless/i.test(p.title);

  const mainProduct = sourceProducts.find(isMainEbook);
  const mainItem: ValueBreakdownItem = {
    title: mainProduct
      ? `Ebook ${cleanProductDisplayTitle(mainProduct.title)}`
      : "Ebook Ruang Ngonten Faceless",
    value: mainProduct ? resolveProductNormalValue(mainProduct) : 300000,
  };

  const productBonusItems: ValueBreakdownItem[] = sourceProducts
    .filter((p) => !isMainEbook(p))
    .map((p) => ({
      title: cleanProductDisplayTitle(p.title),
      value: resolveProductNormalValue(p),
    }))
    .filter((item) => item.value > 0)
    .sort((a, b) => getOrderWeight(a.title) - getOrderWeight(b.title));

  const bonusItems: ValueBreakdownItem[] = [
    PRIVATE_MENTORING_ITEM,
    ...productBonusItems,
  ];

  const totalBonus = bonusItems.reduce((sum, item) => sum + item.value, 0);
  const totalValue = totalBonus + mainItem.value;

  let discountLabel = pricelistDiscountLabel?.trim() || "";
  if (!discountLabel && totalValue > plrPrice && plrPrice > 0) {
    const pct = Math.round((1 - plrPrice / totalValue) * 100);
    discountLabel = `${pct}% OFF`;
  }

  return {
    bonusItems,
    totalBonus,
    mainItem,
    totalValue,
    discountLabel: discountLabel || "95% OFF",
  };
}

export type FeatureBadgeType = "sellable" | "personal" | "lifetime" | null;

export interface ParsedFeatureItem {
  raw: string;
  label: string;
  badgeType: FeatureBadgeType;
  badgeText: string | null;
}

export function parseFeatureBadge(raw: string): ParsedFeatureItem {
  const trimmed = raw.trim();

  // Faceless Style Master & Motion Video Faceless berlisensi Personal Use (Pribadi)
  if (/faceless\s+style\s+master|motion\s+video\s+faceless/i.test(trimmed)) {
    const label = trimmed
      .replace(/\s*\((bisa\s+dijual|plr[^)]*|pribadi|personal\s*use)\)/gi, "")
      .trim();
    return { raw: trimmed, label, badgeType: "personal", badgeText: "Pribadi" };
  }

  if (/\((bisa\s+dijual|plr[^)]*)\)/i.test(trimmed)) {
    const label = trimmed.replace(/\s*\((bisa\s+dijual|plr[^)]*)\)/gi, "").trim();
    return { raw: trimmed, label, badgeType: "sellable", badgeText: "Bisa Dijual" };
  }

  if (/\((pribadi|personal\s*use)\)/i.test(trimmed)) {
    const label = trimmed.replace(/\s*\((pribadi|personal\s*use)\)/gi, "").trim();
    return { raw: trimmed, label, badgeType: "personal", badgeText: "Pribadi" };
  }

  if (/\(lifetime\)/i.test(trimmed)) {
    const label = trimmed.replace(/\s*\(lifetime\)/gi, "").trim();
    return { raw: trimmed, label, badgeType: "lifetime", badgeText: "Lifetime" };
  }

  return { raw: trimmed, label: trimmed, badgeType: null, badgeText: null };
}

export interface TextSegment {
  text: string;
  bold: boolean;
}

const CARD_HIGHLIGHT_REGEX =
  /(Hak Jual Ulang \(PLR\)|Hak Jual Ulang|Bimbingan Privat(?:e)? WhatsApp(?: 1-on-1)?|Bimbingan Privat(?:e)? 1-on-1|8 Juta\+ Produk Digital|Ruang Ngonten|30 Day Creator Challenge|Faceless Style Master|Text-to-Voice Over|Video Footage|Motion Video Faceless|Bikin Konten|10K\+ Views|Aplikasi Editing|Hook Bikin Viral|Foto Jadi Kartun|Template Design|gratis selamanya)/gi;

export function highlightCardPhrases(text: string): TextSegment[] {
  if (!text) return [];
  const parts = text.split(CARD_HIGHLIGHT_REGEX);
  return parts
    .filter((p) => p.length > 0)
    .map((part) => {
      CARD_HIGHLIGHT_REGEX.lastIndex = 0;
      return {
        text: part,
        bold: CARD_HIGHLIGHT_REGEX.test(part),
      };
    });
}

export function buildExpandedPlrFeatures(
  plrFeatures: string[],
  basicFeatures: string[]
): ParsedFeatureItem[] {
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .replace(/\([^)]*\)/g, "")
      .replace(/[^a-z0-9]+/g, " ")
      .trim();

  const isBasicSummaryLine = (s: string) =>
    /semua\s+(benefit|isi).*?(basic|starter)/i.test(s);

  const plrDirect = plrFeatures.filter((f) => !isBasicSummaryLine(f));
  const existingNorms = plrDirect.map(normalize);
  const existingSet = new Set(existingNorms);

  const isDuplicateOrUpgraded = (basicItem: string) => {
    const norm = normalize(basicItem);
    if (existingSet.has(norm)) return true;
    if (norm.includes("bimbingan") && existingNorms.some((x) => x.includes("bimbingan"))) {
      return true;
    }
    if (norm.includes("update materi") && existingNorms.some((x) => x.includes("update materi"))) {
      return true;
    }
    if (norm.includes("ruang ngonten") && existingNorms.some((x) => x.includes("ruang ngonten"))) {
      return true;
    }
    if (norm.includes("30 day") && existingNorms.some((x) => x.includes("30 day"))) {
      return true;
    }
    return false;
  };

  const expandedRaw: string[] = [];

  for (const feat of plrFeatures) {
    if (isBasicSummaryLine(feat)) {
      const upgradedToSellable = /bisa\s+dijual|plr/i.test(feat);
      for (const bf of basicFeatures) {
        if (!bf || typeof bf !== "string" || !bf.trim()) continue;
        if (isDuplicateOrUpgraded(bf)) continue;

        let item = bf.trim();
        if (upgradedToSellable) {
          if (/\((pribadi|personal\s*use)\)/i.test(item)) {
            item = item.replace(/\((pribadi|personal\s*use)\)/gi, "(Bisa Dijual)");
          } else if (!/\((bisa\s+dijual|plr|lifetime)\)/i.test(item)) {
            item = `${item} (Bisa Dijual)`;
          }
        }
        expandedRaw.push(item);
      }
    } else {
      expandedRaw.push(feat.trim());
    }
  }

  const parsed = expandedRaw.map(parseFeatureBadge);

  // Urutkan rapi: Bisa Dijual -> Pribadi -> Benefit Tambahan & Lifetime
  const priority = (t: FeatureBadgeType) =>
    t === "sellable" ? 0 : t === "personal" ? 1 : t === "lifetime" ? 2 : 3;

  return parsed.sort((a, b) => priority(a.badgeType) - priority(b.badgeType));
}
