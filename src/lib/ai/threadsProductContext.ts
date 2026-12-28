export interface ThreadsProductInfo {
  productName: string;
  productSolution: string;
  productPriceInfo: string;
  productFaq: string;
  productBoundaries: string;
}

export const DEFAULT_THREADS_PRODUCT_INFO: ThreadsProductInfo = {
  productName: "",
  productSolution: "",
  productPriceInfo: "",
  productFaq: "",
  productBoundaries: "",
};

const STRUCTURED_MARKER = "_v";

export function parseThreadsProductContext(raw?: string | null): ThreadsProductInfo {
  const clean = typeof raw === "string" ? raw.trim() : "";
  if (!clean) {
    return { ...DEFAULT_THREADS_PRODUCT_INFO };
  }

  if (clean.startsWith("{")) {
    try {
      const parsed = JSON.parse(clean);
      if (parsed && typeof parsed === "object" && (STRUCTURED_MARKER in parsed || "productName" in parsed)) {
        return {
          productName: typeof parsed.productName === "string" ? parsed.productName : "",
          productSolution: typeof parsed.productSolution === "string" ? parsed.productSolution : "",
          productPriceInfo: typeof parsed.productPriceInfo === "string" ? parsed.productPriceInfo : "",
          productFaq: typeof parsed.productFaq === "string" ? parsed.productFaq : "",
          productBoundaries: typeof parsed.productBoundaries === "string" ? parsed.productBoundaries : "",
        };
      }
    } catch {
      // Fallback ke teks biasa jika format lama
    }
  }

  return {
    ...DEFAULT_THREADS_PRODUCT_INFO,
    productSolution: clean,
  };
}

export function serializeThreadsProductContext(info: ThreadsProductInfo): string {
  const cleanInfo: ThreadsProductInfo = {
    productName: (info.productName || "").trim(),
    productSolution: (info.productSolution || "").trim(),
    productPriceInfo: (info.productPriceInfo || "").trim(),
    productFaq: (info.productFaq || "").trim(),
    productBoundaries: (info.productBoundaries || "").trim(),
  };

  const hasAny = Object.values(cleanInfo).some(Boolean);
  if (!hasAny) return "";

  return JSON.stringify({
    _v: 1,
    ...cleanInfo,
  });
}

export function formatThreadsProductContextText(raw?: string | null): string {
  const clean = typeof raw === "string" ? raw.trim() : "";
  if (!clean) return "";

  if (!clean.startsWith("{")) {
    return clean;
  }

  const parsed = parseThreadsProductContext(clean);
  const lines: string[] = [];
  if (parsed.productName) lines.push(`Nama Produk: ${parsed.productName}`);
  if (parsed.productSolution) lines.push(`Manfaat & Solusi: ${parsed.productSolution}`);
  if (parsed.productPriceInfo) lines.push(`Info Harga / Paket: ${parsed.productPriceInfo}`);
  if (parsed.productFaq) lines.push(`FAQ / Pertanyaan Umum: ${parsed.productFaq}`);
  if (parsed.productBoundaries) lines.push(`Batasan / Tidak Termasuk: ${parsed.productBoundaries}`);

  return lines.join("\n");
}
