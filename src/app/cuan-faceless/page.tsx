import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import "./cuan-faceless.css";
import { CuanFacelessNavbar } from "./CuanFacelessNavbar";
import { CuanFacelessScrollContainer } from "./CuanFacelessScrollContainer";
import { PromoCountdownCard } from "./PromoCountdownCard";
import { GuestSocialFooterContent } from "@/components/layout/Footer";
import { getPricingPackagesAction } from "@/app/actions/pengaturan";
import { INITIAL_PACKAGES, mergePricingConfig } from "@/lib/pricing-packages";
import {
  buildExpandedPlrFeatures,
  getPlrValueBreakdown,
  highlightCardPhrases,
} from "./pricingValueHelpers";

export const revalidate = 3600;

export const metadata: Metadata = {
  title:
    "Mau Hasilin Jutaan hingga 2 Digit dari Sosmed Tanpa Nunjukin Wajah? | ruangcreativemuslim",
  description:
    "Cukup 1-2 jam sehari, mulai bangun akun faceless dan bisnis produk digital dari nol. Lengkap dengan 11 bonus spesial (7 produk siap jual ulang/PLR) & bimbingan private 1-on-1 WhatsApp.",
  openGraph: {
    title:
      "Mau Hasilin Jutaan hingga 2 Digit dari Sosmed? Nggak Harus Nunjukin Wajah, Nggak Harus Resign.",
    description:
      "Cukup 1-2 jam sehari, mulai bangun akun faceless dari nol hingga jadi sumber penghasilan jangka panjang. Bonus 11 resource + Bimbingan Private WA.",
    url: "https://www.ruangcreativemuslim.com/cuan-faceless",
    siteName: "ruangcreativemuslim",
    images: [
      {
        url: "/img_paket/paket_ebook.png",
        width: 1200,
        height: 630,
        alt: "Strategi Faceless Creator - ruangcreativemuslim",
      },
    ],
    locale: "id_ID",
    type: "website",
  },
};

const CHECKOUT_HREF = "/checkout?type=PRO_BOOK_PRO";

const HERO_TRUST_ITEMS = [
  "Sekali bayar",
  "Akses selamanya",
  "Free update",
  "Free bimbingan",
] as const;

function OliveCheckCircle({ className = "" }: { className?: string }) {
  return (
    <span
      className={`w-[24px] h-[24px] sm:w-[26px] sm:h-[26px] rounded-full bg-[#768D32] border-[1.75px] border-[#272D39] dark:border-white/25 inline-flex items-center justify-center shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        viewBox="0 0 16 16"
        fill="none"
        className="w-3.5 h-3.5 text-[#FFFFFF]"
      >
        <path
          d="M3.5 8.5L6.5 11.5L12.5 4.75"
          stroke="currentColor"
          strokeWidth="2.3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </span>
  );
}

function OliveNumberCircle({ number }: { number: number }) {
  return (
    <span
      className="w-[26px] h-[26px] sm:w-[28px] sm:h-[28px] rounded-full bg-[#768D32] border-[1.75px] border-[#272D39] dark:border-white/25 text-[#FFFFFF] inline-flex items-center justify-center shrink-0 font-bold text-[13px] sm:text-[14px] leading-none"
      aria-hidden="true"
    >
      {number}
    </span>
  );
}

function SectionEyebrow({ children }: { children: React.ReactNode }) {
  return (
    <span className="cf-eyebrow inline-flex items-center px-4 sm:px-5 py-1.5 rounded-full text-[13px] sm:text-[15px] font-medium tracking-[-0.01em] w-fit">
      {children}
    </span>
  );
}

export default async function CuanFacelessLandingPage() {
  let rawPricingConfig: unknown = null;
  try {
    rawPricingConfig = await getPricingPackagesAction();
  } catch {
    rawPricingConfig = null;
  }

  const pricingConfig = mergePricingConfig(rawPricingConfig);
  const basicPackage =
    pricingConfig.packages?.PRO_BOOK || INITIAL_PACKAGES.PRO_BOOK;
  const plrPackage =
    pricingConfig.packages?.PRO_BOOK_PRO || INITIAL_PACKAGES.PRO_BOOK_PRO;
  const rawPlrFeatures = Array.isArray(plrPackage.features)
    ? plrPackage.features.filter((f) => typeof f === "string" && f.trim() !== "")
    : [];
  const rawBasicFeatures = Array.isArray(basicPackage?.features)
    ? basicPackage.features.filter((f) => typeof f === "string" && f.trim() !== "")
    : [];
  const expandedPlrFeatures = buildExpandedPlrFeatures(
    rawPlrFeatures,
    rawBasicFeatures
  );
  const valueBreakdown = await getPlrValueBreakdown(
    plrPackage.bundledProductIds,
    plrPackage.price,
    plrPackage.discountLabel
  );
  const priceLabelShort =
    plrPackage.price >= 1000 && plrPackage.price % 1000 === 0
      ? `Rp ${plrPackage.price / 1000}rb`
      : `Rp ${plrPackage.price.toLocaleString("id-ID")}`;

  return (
    <CuanFacelessScrollContainer>
      {/* Centered Canvas Container (Lebar Tetap 680px dengan Grid Background #F9FAF6 / Dark #14161B) */}
      <div className="cf-grid-bg mx-auto w-full max-w-[680px] min-h-full border-x border-[#272D39]/15 dark:border-white/15 shadow-[0_0_40px_rgba(39,45,57,0.06)] dark:shadow-[0_0_40px_rgba(0,0,0,0.45)] flex flex-col justify-between overflow-x-clip">
        {/* Sticky Top Navbar Inside Canvas */}
        <CuanFacelessNavbar />

        {/* Main Content — Jarak Antar Section Presisi 50px */}
        <main className="flex-1 w-full px-5 sm:px-9 pt-8 sm:pt-10 pb-14 sm:pb-16 flex flex-col gap-[50px]">
          {/* ==============================================================
              SECTION 1: HERO
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Strategi Faceless Creator</SectionEyebrow>

            <h1 className="cf-font-display cf-heading-shadow mt-5 text-[31px] sm:text-[44px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.2] sm:leading-[1.15]">
              <span className="sm:block">Mau hasilin jutaan hingga</span>{" "}
              <span className="sm:block sm:mt-0.5">2 digit dari sosmed?</span>
              <span className="block mt-1.5 sm:mt-1 sm:whitespace-nowrap">
                Nggak harus{" "}
                <span className="inline-block bg-[#768D32] text-[#FFFFFF] px-2 sm:px-2.5 py-0.5 rounded-[8px] -rotate-[1deg] leading-[1.06] align-baseline">
                  nunjukin wajah,
                </span>
              </span>
              <span className="block mt-1.5 sm:whitespace-nowrap">
                nggak harus{" "}
                <span className="inline-block bg-[#768D32] text-[#FFFFFF] px-2 sm:px-2.5 py-0.5 rounded-[8px] -rotate-[1deg] leading-[1.06] align-baseline">
                  resign.
                </span>
              </span>
            </h1>

            <p className="mt-5 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55] max-w-[560px]">
              Cukup luangkan <strong className="font-bold">1-2 jam sehari,</strong>{" "}
              mulai bangun <strong className="font-bold">akun faceless</strong> dari
              nol hingga jadi sumber cuan{" "}
              <strong className="font-bold">
                jutaan sampai 2 digit jangka panjang.
              </strong>
            </p>

            <div className="mt-6">
              <a
                href="#promo"
                className="cf-cta-btn cf-font-display inline-flex items-center justify-center px-6 sm:px-7 py-2.5 sm:py-3 rounded-[16px] font-extrabold text-[17px] sm:text-[20px] tracking-[-0.02em]"
              >
                Daftar Sekarang
              </a>
            </div>

            {/* Dashed Trust Bar (Grid 2x2 di Mobile, 1 Baris Rapi di Desktop) */}
            <div className="cf-dashed-box w-full mt-7 px-3.5 sm:px-5 py-3.5 sm:py-4 grid grid-cols-2 sm:flex sm:flex-nowrap sm:items-center sm:justify-between gap-x-2.5 sm:gap-x-3 gap-y-2.5">
              {HERO_TRUST_ITEMS.map((label) => (
                <div
                  key={label}
                  className="inline-flex items-center gap-1.5 sm:gap-2 text-[13px] sm:text-[14.5px] font-medium text-[#272D39] dark:text-[#E5E7EB] whitespace-nowrap"
                >
                  <OliveCheckCircle />
                  <span>{label}</span>
                </div>
              ))}
            </div>
          </section>

          {/* ==============================================================
              SECTION 2: AWAL PERJUANGAN (BERAWAL DARI TAKUT KENA PHK.)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Awal Perjuangan</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              Berawal dari takut kena PHK.
            </h2>

            <div className="mt-5 space-y-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              <p>
                Di tahun 2025, kantor saya mulai banyak melakukan{" "}
                <strong className="font-bold">PHK.</strong> Jujur, saat itu saya
                khawatir suatu hari giliran saya yang mengalaminya.
              </p>
              <p>
                Akhirnya, saya mulai serius mencari cara{" "}
                <strong className="font-bold">
                  menghasilkan uang tambahan hanya lewat HP dari rumah,
                </strong>{" "}
                tanpa harus ninggalin pekerjaan utama.
              </p>
              <p>
                Dari situ saya mulai membangun{" "}
                <strong className="font-bold">produk digital</strong> dan
                memasarkannya lewat{" "}
                <strong className="font-bold">konten faceless</strong> dari nol.
              </p>
            </div>

            {/* Neo-Brutalist Achievement Card */}
            <div className="cf-card w-full mt-7 p-5 sm:p-7">
              <h3 className="cf-font-display text-[21px] sm:text-[26px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.025em] leading-[1.18] mb-4">
                Alhamdulillah, ternyata peluangnya besar banget!
              </h3>

              <ol className="space-y-3 text-[14.5px] sm:text-[16px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                <li className="flex items-start gap-3">
                  <OliveNumberCircle number={1} />
                  <span className="pt-0.5">
                    Berhasil bangun{" "}
                    <strong className="font-bold">
                      2 akun Instagram dari NOL
                    </strong>{" "}
                    hingga tembus{" "}
                    <strong className="font-bold">
                      164RB &amp; 211RB followers (total 375RB+).
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveNumberCircle number={2} />
                  <span className="pt-0.5">
                    Konten yang awalnya sepi penonton, kini rutin masuk{" "}
                    <strong className="font-bold">FYP &amp; VIRAL</strong>{" "}
                    hingga ratusan ribu views.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveNumberCircle number={3} />
                  <span className="pt-0.5">
                    Punya penghasilan harian dari produk digital dengan total{" "}
                    <strong className="font-bold">
                      omzet bulanan tembus 2 digit.
                    </strong>
                  </span>
                </li>
              </ol>
            </div>

            {/* IG 3-Phones Proof (Full-Width) + Callout Strip & Arrow Pointing to Insights */}
            <div className="w-full mt-8 flex flex-col">
              <div className="w-full">
                <Image
                  src="/cuan-faceless/v2-awal-cerita.webp"
                  alt="Bukti akun Instagram ruangcreativemuslim 164RB pengikut, papamenyapa 211RB pengikut, dan insight postingan tembus 283.908 tayangan"
                  width={1280}
                  height={1051}
                  className="w-full h-auto object-contain block select-none dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]"
                  priority
                />
              </div>

              <div className="w-full mt-5 flex items-center justify-between gap-2 sm:gap-5">
                {/* Left Callout Copy (Ukuran & warna font disamakan dengan paragraf cerita) */}
                <div className="flex-1 min-w-0">
                  <p className="text-[15px] sm:text-[17px] leading-[1.5] sm:leading-[1.55] text-[#272D39] dark:text-[#E5E7EB] font-normal">
                    1x post bisa tembus{" "}
                    <strong className="font-bold whitespace-nowrap">
                      280K+ views
                    </strong>
                  </p>
                  <p className="mt-1 text-[15px] sm:text-[17px] leading-[1.5] sm:leading-[1.55] text-[#272D39] dark:text-[#E5E7EB] font-normal">
                    Seru banget lihat progres konten-kontennya!
                  </p>
                </div>

                {/* Hand-drawn Tapered Brush Curved Arrow pointing up-right toward the 3rd Insights phone */}
                <div className="shrink-0 -mt-5 sm:-mt-10 -mx-0.5 sm:mx-0 w-[54px] sm:w-[112px]">
                  <svg
                    viewBox="0 0 132 104"
                    fill="none"
                    className="w-full h-auto text-[#272D39] dark:text-[#E5E7EB]"
                    aria-hidden="true"
                  >
                    <path
                      d="M7 93C38 92 78 73 102 22C104 18 110 21 108 26C86 78 44 98 8 96C5 95.8 5 93 7 93Z"
                      fill="currentColor"
                    />
                    <path
                      d="M78 32C90 25 101 17 109 8C111 6 115 7 115 10C115 22 117 35 122 46C123.5 49.5 119 52 116.5 49C111.5 42 109 32 108 22C100 29 91 35 82 39C78 40.5 75 34.5 78 32Z"
                      fill="currentColor"
                    />
                  </svg>
                </div>

                {/* Right Tilted Lime Badge */}
                <div className="shrink-0">
                  <div className="cf-badge-tilted cf-font-display inline-flex items-center justify-center px-3 sm:px-6 py-1.5 sm:py-2.5 rounded-[12px] sm:rounded-[14px] font-extrabold text-[13px] sm:text-[19px] tracking-[-0.02em] whitespace-nowrap select-none">
                    FYP &amp; Viral
                  </div>
                </div>
              </div>
            </div>

            {/* Dashed Callout Box */}
            <div className="cf-dashed-box w-full mt-7 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Enaknya bisnis ini: produknya cukup dibuat{" "}
                <strong className="font-bold">sekali,</strong> tapi bisa
                menghasilkan{" "}
                <strong className="font-bold">berkali-kali.</strong>
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 3: BERBAGI MANFAAT (BUKAN CUMA BERHASIL DI SAYA.)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Berbagi Manfaat</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              <span className="block">Bukan cuma</span>
              <span className="block">berhasil di saya.</span>
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Banyak teman-teman yang langsung mempraktekkan pola ngonten
              ilustrasi faceless ini. Dan{" "}
              <strong className="font-bold">
                GONG-nya, qadarullah mereka juga ikut pecah telor &amp; viral!
              </strong>
            </p>

            <div className="w-full mt-7 grid grid-cols-[minmax(0,1.55fr)_minmax(0,1fr)] sm:grid-cols-[minmax(0,1.85fr)_minmax(0,1fr)] items-center gap-3 sm:gap-5">
              <img
                src="/preview/manfaat-phones-only.webp"
                alt="Testimoni member yang pecah telor dan 1x post viewnya tembus ratusan ribu"
                draggable={false}
                decoding="async"
                className="w-full h-auto aspect-[902/659] object-contain block select-none dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]"
              />
              <div className="flex flex-col items-start gap-2 sm:gap-3 text-left">
                <p className="text-[11.5px] sm:text-[16px] leading-[1.44] sm:leading-[1.5] text-[#272D39] dark:text-[#E5E7EB]">
                  Ada yang bersyukur <strong className="font-bold">pecah telor</strong>{" "}
                  dan ada juga yang{" "}
                  <strong className="font-bold">1x post viewnya 100K.</strong>
                </p>
                <div className="self-center w-[42px] sm:w-[72px] text-[#272D39] dark:text-[#E5E7EB]" aria-hidden="true">
                  <svg viewBox="0 0 132 104" fill="none" className="w-full h-auto -scale-x-100">
                    <path d="M7 93C38 92 78 73 102 22C104 18 110 21 108 26C86 78 44 98 8 96C5 95.8 5 93 7 93Z" fill="currentColor" />
                    <path d="M78 32C90 25 101 17 109 8C111 6 115 7 115 10C115 22 117 35 122 46C123.5 49.5 119 52 116.5 49C111.5 42 109 32 108 22C100 29 91 35 82 39C78 40.5 75 34.5 78 32Z" fill="currentColor" />
                  </svg>
                </div>
                <span className="cf-badge-tilted cf-font-display inline-flex items-center justify-center w-full py-1.5 sm:py-2.5 px-3 sm:px-5 rounded-[12px] sm:rounded-[14px] font-extrabold text-[13px] sm:text-[19px] tracking-[-0.02em] whitespace-nowrap select-none">
                  Bermanfaat
                </span>
              </div>
            </div>

            <div className="cf-dashed-box w-full mt-7 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Ini jadi bukti bahwa{" "}
                <strong className="font-bold">
                  polanya bukan cuma jalan di akun saya, tapi juga bisa diikuti
                  oleh pemula yang mau praktek.
                </strong>{" "}
                Alhamdulillah.
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 4: CUAN PRODUK DIGITAL (TEMBUS 156 JUTA TANPA TAMPIL WAJAH.)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Cuan Produk Digital</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              <span className="block">Tembus 156 juta</span>
              <span className="block">tanpa tampil wajah.</span>
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Ini bukti nyata hasil penjualan yang berhasil{" "}
              <strong className="font-bold">
                saya kumpulkan hanya dalam beberapa bulan
              </strong>{" "}
              dari bisnis produk digital lewat ngonten faceless, tanpa perlu
              muncul di depan kamera.
            </p>

            <div className="w-full mt-7">
              <Image
                src="/cuan-faceless/v2-cuan-final.webp"
                alt="Grafik omzet penjualan produk digital dan Lifetime Sales 156.718.800 IDR"
                width={1280}
                height={783}
                className="w-full h-auto object-contain block select-none dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]"
              />
            </div>

            <div className="cf-dashed-box w-full mt-7 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Alhamdulillah, lewat produk digital akhirnya{" "}
                <strong className="font-bold">100 juta pertama saya</strong>{" "}
                berhasil terwujud!
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 5: APAKAH INI YANG KAMU RASAKAN? (PAIN POINTS)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Apakah ini yang kamu rasakan?</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              Pernah ngerasain posisi ini?
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Saya tahu persis{" "}
              <strong className="font-bold">
                masalah yang sedang kamu hadapi saat ini:
              </strong>
            </p>

            <div className="cf-card w-full mt-6 p-5 sm:p-7">
              <ul className="space-y-3.5 text-[14.5px] sm:text-[16px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Pengen cuan dari sosmed, tapi{" "}
                    <strong className="font-bold">
                      nggak nyaman tampil di depan kamera.
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Sudah tonton banyak tutorial gratis, tapi{" "}
                    <strong className="font-bold">
                      tetap bingung langkah mulainya dari mana.
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Mau mulai ngonten, tapi{" "}
                    <strong className="font-bold">
                      sibuk kerja dan nggak punya banyak waktu luang.
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Takut sudah capek bikin konten setiap hari,{" "}
                    <strong className="font-bold">
                      tapi views sepi &amp; nggak ada hasilnya.
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Takut <strong className="font-bold">dicengin orang</strong>{" "}
                    saat baru mulai mencoba hal baru.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Takut{" "}
                    <strong className="font-bold">
                      salah pilih produk digital,
                    </strong>{" "}
                    sudah dibuat susah payah tapi nggak ada yang beli.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Sudah promosi ke sana-sini, tapi{" "}
                    <strong className="font-bold">
                      penjualan masih zonk juga.
                    </strong>
                  </span>
                </li>
              </ul>
            </div>
          </section>

          {/* ==============================================================
              SECTION 6: SOLUSI — MEMPERKENALKAN RUANG NGONTEN FACELESS!
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Solusi</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              Memperkenalkan ruang ngonten faceless!
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Nggak perlu lagi buang waktu berbulan-bulan{" "}
              <em>trial &amp; error</em> sendirian.{" "}
              <strong className="font-bold">RUANG NGONTEN</strong> adalah sistem
              kerja A-Z untuk membangun{" "}
              <strong className="font-bold">
                akun faceless yang siap menghasilkan cuan.
              </strong>{" "}
              Tinggal ikuti polanya!
            </p>

            <div className="w-full mt-7 grid grid-cols-[144px_minmax(0,1fr)] sm:grid-cols-[318px_minmax(0,1fr)] items-center gap-3.5 sm:gap-5">
              <img
                src="/preview/solusi-books-only.webp"
                alt="Ebook Ruang Ngonten Faceless dan 30 Day Creator Challenge"
                draggable={false}
                decoding="async"
                className="w-full h-auto aspect-[674/548] object-contain block select-none dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]"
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

            <div className="cf-dashed-box w-full mt-6 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Sudah dipercaya &amp; dipraktekkan{" "}
                <strong className="font-bold">1.000+ kreator</strong> dengan
                banyak <strong className="font-bold">hasil positif.</strong>
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 7: TENTANG PANDUAN (APA ITU RUANG NGONTEN FACELESS?)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Tentang Panduan</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              Apa itu ruang ngonten faceless?
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Ruang Ngonten Faceless adalah{" "}
              <strong className="font-bold">panduan praktis step-by-step</strong>{" "}
              untuk membantu kamu:
            </p>

            <div className="cf-card w-full mt-6 p-5 sm:p-7">
              <ul className="space-y-3.5 text-[14.5px] sm:text-[16px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Bangun akun sosmed{" "}
                    <strong className="font-bold">dari nol follower</strong>{" "}
                    sampai tertarget
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Ngonten konsisten{" "}
                    <strong className="font-bold">
                      tanpa harus nunjukin wajah
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Jualan online{" "}
                    <strong className="font-bold">
                      tanpa ribet stok atau kirim barang fisik
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Eksekusi harian jelas{" "}
                    <strong className="font-bold">
                      tanpa bingung harus mulai dari mana
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Punya peluang nyata{" "}
                    <strong className="font-bold">
                      menghasilkan cuan dari konten &amp; produk digital
                    </strong>
                  </span>
                </li>
              </ul>
            </div>

            <div className="cf-dashed-box w-full mt-6 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Intinya, semua dijelasin{" "}
                <strong className="font-bold">step-by-step, praktikal,</strong>{" "}
                dan{" "}
                <strong className="font-bold">
                  bisa langsung dipraktekkan hari ini juga.
                </strong>
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 8: ISI RUANG NGONTEN (7 FASE)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Isi ruang ngonten</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              7 fase ruang ngonten.
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Peta jalan lengkap{" "}
              <strong className="font-bold">
                mulai ngonten hingga monetisasi dari nol:
              </strong>
            </p>

            <div className="w-full mt-7">
              <Image
                src="/cuan-faceless/v2-isi-ruang-ngonten.webp"
                alt="7 Fase Isi Ruang Ngonten Faceless: Mindset Kreator Muslim, Nentuin Arah Langkah, Bangun Akun Unikmu, Riset Bahan Konten, Ayok Gass Ngonten, Produk Digital dan Monetisasi, Analisa dan Evaluasi"
                width={1280}
                height={1169}
                className="w-full h-auto object-contain block select-none dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]"
              />
            </div>

            <div className="cf-dashed-box w-full mt-6 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Dibahas tuntas mulai dari{" "}
                <strong className="font-bold">
                  mindset, menentukan arah niche, membangun akun,
                </strong>{" "}
                riset bahan konten,{" "}
                <strong className="font-bold">produksi cepat, monetisasi,</strong>{" "}
                hingga{" "}
                <strong className="font-bold">analisa &amp; evaluasi.</strong>
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 9: YANG KAMU DAPETIN.
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Yang didapetin</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              Yang kamu dapetin.
            </h2>

            <div className="cf-card w-full mt-6 p-5 sm:p-7">
              <ul className="space-y-3.5 text-[14.5px] sm:text-[16px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Peta bisnis produk digital
                    </strong>{" "}
                    dari nol sampai paham alur uangnya.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Panduan membangun akun Instagram faceless
                    </strong>{" "}
                    yang rapi dan menarik audiens yang tepat.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Teknik riset &amp; produksi konten viral
                    </strong>{" "}
                    biar nggak pernah kehabisan ide setiap hari.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Strategi distribusi &amp; funnel jualan
                    </strong>{" "}
                    agar kontenmu berujung transferan, bukan cuma likes.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Akses{" "}
                    <strong className="font-bold">
                      8 juta+ produk digital siap jual (PLR),
                    </strong>{" "}
                    langsung jual ulang tanpa perlu bikin dari nol.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Modul ebook lengkap plus video tutorial
                    </strong>{" "}
                    yang gampang diikuti sambil praktek.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">11 bonus spesial</strong>{" "}
                    berisi aset produksi pribadi &amp; produk{" "}
                    <strong className="font-bold">
                      siap jual kembali (100% profit milikmu).
                    </strong>
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">Cara monetisasi cepat</strong>{" "}
                    meskipun kamu belum punya produk sendiri sama sekali.
                  </span>
                </li>
              </ul>
            </div>
          </section>

          {/* ==============================================================
              SECTION 10: KEUNGGULAN TUTORIAL INI. (+ MID-PAGE CTA BRIDGE)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Keunggulan</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              Keunggulan tutorial ini.
            </h2>

            <div className="cf-card w-full mt-6 p-5 sm:p-7">
              <ul className="space-y-3.5 text-[14.5px] sm:text-[16px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Praktek{" "}
                    <strong className="font-bold">
                      100% cukup pakai HP doang,
                    </strong>{" "}
                    nggak wajib punya laptop atau kamera mahal.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Ada{" "}
                    <strong className="font-bold">
                      Roadmap Harian 30 Hari,
                    </strong>{" "}
                    jadi tiap hari tahu persis harus ngapain biar anti-mager.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Dapat{" "}
                    <strong className="font-bold">
                      1.000+ Contekan Hook Anti-Skip
                    </strong>{" "}
                    supaya videomu betah ditonton sampai habis.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Bimbingan private 1-on-1 langsung via WhatsApp,
                    </strong>{" "}
                    jadi kalau mentok di tengah jalan tinggal tanya!
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Ramah untuk{" "}
                    <strong className="font-bold">pemula &amp; gaptek</strong>{" "}
                    (semua dijelaskan pelan dari dasar).
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Kombinasi{" "}
                    <strong className="font-bold">
                      modul tertulis &amp; video praktek
                    </strong>{" "}
                    sehingga mudah langsung ditiru.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    Akses materi{" "}
                    <strong className="font-bold">selamanya (lifetime),</strong>{" "}
                    fleksibel dipelajari kapan saja sepulang kerja.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Gratis update materi seumur hidup
                    </strong>{" "}
                    kalau ada strategi atau fitur AI terbaru.
                  </span>
                </li>
              </ul>
            </div>

            {/* Mid-Page Conversion Bridge CTA */}
            <div className="w-full mt-8 flex flex-col items-center text-center">
              <a
                href="#promo"
                className="cf-cta-btn cf-font-display inline-flex items-center justify-center px-6 sm:px-8 py-2.5 sm:py-3 rounded-[16px] font-extrabold text-[16.5px] sm:text-[19px] tracking-[-0.02em]"
              >
                Cek 11 Bonus &amp; Harga Promo ↓
              </a>
              <div className="cf-dashed-box w-full mt-7 px-5 sm:px-7 py-4 flex items-center gap-3.5 text-left">
                <OliveCheckCircle />
                <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                  Sekali bayar,{" "}
                  <strong className="font-bold">
                    akses langsung terbuka otomatis
                  </strong>{" "}
                  &amp; berlaku{" "}
                  <strong className="font-bold">seumur hidup.</strong>
                </p>
              </div>
            </div>
          </section>

          {/* ==============================================================
              SECTION 11: 7 BONUS SPESIAL (BISA DIJUAL) — VALUE STACKING #1
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Bonus spesial (bisa dijual)</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              7 Bonus spesial (bisa dijual)
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Semua produk di bawah ini sudah termasuk{" "}
              <strong className="font-bold">Hak Jual Ulang (PLR),</strong>{" "}
              jadi bebas kamu jual lagi dengan keuntungan{" "}
              <strong className="font-bold">100% milikmu.</strong>
            </p>

            <div className="w-full mt-7">
              <Image
                src="/cuan-faceless/v2-7bonus-final.webp"
                alt="7 Bonus Spesial (Bisa dijual): 8 Juta Produk Digital, Template Design Produk, Rekomendasi Aplikasi Editing, Bikin Foto Jadi Kartun, 1000 Contekan Hook, Teknik Cepat Bikin Konten, dan Rahasia Ngonten 10RB Views"
                width={1280}
                height={995}
                className="w-full h-auto object-contain block select-none dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]"
              />
            </div>

            <div className="cf-dashed-box w-full mt-7 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Cukup jual Rp 75rb ke{" "}
                <strong className="font-bold">2 pembeli saja</strong> (atau Rp
                50rb ke 3 orang),{" "}
                <strong className="font-bold">
                  modal {priceLabelShort} hari ini langsung balik 100%,
                </strong>{" "}
                sisanya murni keuntungan bersih selamanya!
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 12: DILENGKAPI 4 BONUS SPESIAL (PERSONAL USE) — VALUE STACKING #2
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Bonus spesial (personal use)</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              Dilengkapi 4 bonus spesial (personal use)
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Toolkit pribadi untuk membantu kamu{" "}
              <strong className="font-bold">
                produksi konten faceless 5x lebih cepat
              </strong>{" "}
              tanpa buang waktu cari bahan dari nol.
            </p>

            <div className="w-full mt-7">
              <Image
                src="/cuan-faceless/v2-bonus-4-covers.webp"
                alt="4 Bonus Spesial (Personal Use): Toolkit Ubah Teks Jadi Voice Over, Faceless Style Master, Footage B-Roll Siap Pakai, dan Motion Video Faceless"
                width={1280}
                height={522}
                className="w-full h-auto object-contain block select-none dark:drop-shadow-[0_14px_26px_rgba(0,0,0,0.55)]"
              />
            </div>

            <div className="cf-dashed-box w-full mt-7 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Nggak perlu pusing lagi: mulai dari{" "}
                <strong className="font-bold">toolkit voice over,</strong>{" "}
                <strong className="font-bold">video footage siap pakai,</strong>{" "}
                <strong className="font-bold">faceless style master,</strong>{" "}
                hingga{" "}
                <strong className="font-bold">motion video faceless</strong>{" "}
                sudah siap langsung kamu pakai!
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 13: PROMO SPESIAL KUOTA TERBATAS! (#promo)
             ============================================================== */}
          <section
            id="promo"
            className="w-full flex flex-col items-center text-center scroll-mt-24"
          >
            <SectionEyebrow>Daftar sekarang!</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              <span className="block">Promo spesial</span>
              <span className="block">kuota terbatas!</span>
            </h2>

            <p className="mt-4 text-[15px] sm:text-[16.5px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55] max-w-[520px] text-balance">
              Amankan otomatis <strong className="font-bold">11 Bonus Spesial</strong>{" "}
              + <strong className="font-bold">Harga Promo {valueBreakdown.discountLabel}</strong>.{" "}
              Cukup investasi <strong className="font-bold">{priceLabelShort} sekali bayar</strong>{" "}
              untuk akses selamanya sebelum timer habis!
            </p>

            {/* Live Evergreen 3D Flip Clock Countdown Card */}
            <div className="w-full mt-6">
              <PromoCountdownCard />
            </div>

            {/* Value Breakdown Card — Kalau Semua Bonus Ini Dibeli Terpisah */}
            <div className="cf-card w-full max-w-[440px] sm:max-w-[480px] mx-auto mt-5 p-5 sm:p-6 flex flex-col text-left">
              <h3 className="cf-font-display text-[17px] sm:text-[20px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.02em] leading-snug">
                Kalau semua bonus ini dibeli terpisah:
              </h3>

              {/* Daftar Bonus dari Ruang Belajar */}
              <ul className="mt-4 space-y-2 text-[13px] sm:text-[14px]">
                {valueBreakdown.bonusItems.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-baseline justify-between gap-3 leading-snug"
                  >
                    <span className="text-[#272D39] dark:text-[#E5E7EB]">{item.title}</span>
                    <span className="text-[#656565] dark:text-[#9CA3AF] line-through decoration-[#656565]/80 dark:decoration-[#9CA3AF]/80 tabular-nums whitespace-nowrap shrink-0">
                      Rp {item.value.toLocaleString("id-ID")}
                    </span>
                  </li>
                ))}
              </ul>

              {/* Subtotal Bonus + Ebook Utama */}
              <div className="mt-4 pt-3.5 border-t-[1.5px] border-dashed border-[#272D39]/25 dark:border-white/20 space-y-2 text-[13.5px] sm:text-[14.5px]">
                <div className="flex items-baseline justify-between gap-3 font-bold text-[#272D39] dark:text-white">
                  <span>TOTAL BONUS</span>
                  <span className="line-through decoration-[#272D39]/70 dark:decoration-white/70 tabular-nums whitespace-nowrap shrink-0">
                    Rp {valueBreakdown.totalBonus.toLocaleString("id-ID")}
                  </span>
                </div>
                <div className="flex items-baseline justify-between gap-3 font-bold text-[#272D39] dark:text-white">
                  <span>{valueBreakdown.mainItem.title}</span>
                  <span className="line-through decoration-[#272D39]/70 dark:decoration-white/70 tabular-nums whitespace-nowrap shrink-0">
                    Rp {valueBreakdown.mainItem.value.toLocaleString("id-ID")}
                  </span>
                </div>
              </div>

              {/* Total Value Highlight Bar */}
              <div className="mt-4 px-3.5 sm:px-4 py-3.5 rounded-[12px] bg-[#272D39] dark:bg-[#11151D] dark:border dark:border-white/15 text-[#FFFFFF] flex items-center justify-between gap-2 sm:gap-3">
                <div className="flex flex-col items-start shrink-0">
                  <span className="cf-font-display font-extrabold text-[14px] sm:text-[17px] leading-tight">
                    Total Value
                  </span>
                  <span className="mt-1 inline-flex items-center px-2 py-0.5 rounded-[6px] bg-[#FF6C6D]/20 text-[#FF6C6D] font-bold text-[10px] sm:text-[11px] uppercase tracking-wider whitespace-nowrap">
                    Hemat {valueBreakdown.discountLabel}
                  </span>
                </div>
                <span className="cf-font-display font-extrabold text-[18px] sm:text-[26px] text-[#DCE888] tracking-[-0.02em] leading-none tabular-nums whitespace-nowrap">
                  Rp {valueBreakdown.totalValue.toLocaleString("id-ID")},-
                </span>
              </div>
            </div>

            {/* Dynamic Paket Ebook Pro (PLR) Card */}
            <div className="cf-card w-full max-w-[440px] sm:max-w-[480px] mx-auto mt-5 p-5 sm:p-6 relative flex flex-col text-left">
              {/* Top Badges Row */}
              <div className="flex flex-wrap items-center gap-2">
                {plrPackage.highlightText &&
                plrPackage.highlightText.trim() !== "" ? (
                  <span className="inline-flex items-center px-3 py-1 rounded-[8px] bg-[#272D39] dark:bg-[#11151D] dark:border dark:border-white/15 text-[#DCE888] text-[11px] sm:text-[12px] font-bold uppercase tracking-wider">
                    {plrPackage.highlightText}
                  </span>
                ) : (
                  <span className="inline-flex items-center px-3 py-1 rounded-[8px] bg-[#272D39] dark:bg-[#11151D] dark:border dark:border-white/15 text-[#FFFFFF] text-[12px] font-medium">
                    Sekarang promo
                  </span>
                )}
                {plrPackage.discountLabel && (
                  <span className="inline-flex items-center px-2.5 py-0.5 rounded-[7px] bg-[#FF6C6D]/12 dark:bg-[#FF6C6D]/20 text-[#FF6C6D] dark:text-[#FCA5A5] font-bold text-[12px] sm:text-[13px] uppercase tracking-wide">
                    {plrPackage.discountLabel}
                  </span>
                )}
              </div>

              {/* Package Title & Description */}
              <h3 className="cf-font-display mt-3 text-[21px] sm:text-[25px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.025em] leading-tight">
                {plrPackage.name}
              </h3>

              {plrPackage.desc && (
                <p className="mt-1.5 text-[13.5px] sm:text-[14.5px] text-[#272D39]/80 dark:text-[#D1D5DB] leading-[1.5]">
                  {highlightCardPhrases(plrPackage.desc).map((seg, i) =>
                    seg.bold ? (
                      <strong key={i} className="font-bold text-[#272D39] dark:text-white">
                        {seg.text}
                      </strong>
                    ) : (
                      <span key={i}>{seg.text}</span>
                    )
                  )}
                </p>
              )}

              {/* Price & Period Row */}
              <div className="mt-4 flex flex-wrap items-baseline gap-x-2 gap-y-1 sm:gap-2.5">
                <span className="cf-font-display font-extrabold text-[32px] sm:text-[42px] text-emerald-600 dark:text-emerald-400 tracking-[-0.025em] leading-none">
                  Rp {plrPackage.price.toLocaleString("id-ID")}
                </span>
                {plrPackage.periodLabel && (
                  <span className="text-[12.5px] sm:text-[14px] font-semibold text-[#656565] dark:text-[#9CA3AF]">
                    / {plrPackage.periodLabel}
                  </span>
                )}
              </div>

              {/* Strikethrough Total & Akses Selamanya di bawahnya */}
              <div className="mt-2 flex flex-col items-start gap-0.5">
                {valueBreakdown.totalValue > plrPackage.price && (
                  <span className="text-[13px] sm:text-[14px] font-medium text-[#656565] dark:text-[#9CA3AF]">
                    Total{" "}
                    <span className="line-through decoration-[#656565] dark:decoration-[#9CA3AF] decoration-[1.5px]">
                      Rp {valueBreakdown.totalValue.toLocaleString("id-ID")}
                    </span>
                  </span>
                )}
                {plrPackage.subBillingText && (
                  <span className="text-[13px] sm:text-[14px] font-bold text-emerald-600 dark:text-emerald-400">
                    {plrPackage.subBillingText}
                  </span>
                )}
              </div>

              {/* Expanded Features List */}
              {expandedPlrFeatures.length > 0 && (
                <div className="mt-4 pt-4 border-t-[1.5px] border-dashed border-[#272D39]/25 dark:border-white/20">
                  <ul className="space-y-2.5 text-[13.5px] sm:text-[14.5px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.45]">
                    {expandedPlrFeatures.map((item, idx) => (
                      <li key={idx} className="flex items-start gap-2.5">
                        <OliveCheckCircle className="mt-0.5" />
                        <span className="flex-1">
                          <span>
                            {highlightCardPhrases(item.label).map((seg, i) =>
                              seg.bold ? (
                                <strong key={i} className="font-bold">
                                  {seg.text}
                                </strong>
                              ) : (
                                <span key={i}>{seg.text}</span>
                              )
                            )}
                          </span>
                          {item.badgeType === "sellable" && (
                            <>
                              {" "}
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-emerald-100 text-emerald-700 border border-emerald-300/90 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-700/60 font-bold text-[10.5px] sm:text-[11px] leading-tight align-middle whitespace-nowrap">
                                {item.badgeText}
                              </span>
                            </>
                          )}
                          {item.badgeType === "personal" && (
                            <>
                              {" "}
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-sky-100 text-sky-800 border border-sky-300/90 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-700/60 font-semibold text-[10.5px] sm:text-[11px] leading-tight align-middle whitespace-nowrap">
                                {item.badgeText}
                              </span>
                            </>
                          )}
                          {item.badgeType === "lifetime" && (
                            <>
                              {" "}
                              <span className="inline-flex items-center px-2 py-0.5 rounded-md bg-[#DCE888] text-[#272D39] border border-[#272D39]/35 dark:border-[#0B0D11] font-bold text-[10.5px] sm:text-[11px] leading-tight align-middle whitespace-nowrap">
                                {item.badgeText}
                              </span>
                            </>
                          )}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              {/* Card CTA Button -> Direct Checkout PRO_BOOK_PRO */}
              <Link
                prefetch={true}
                href={CHECKOUT_HREF}
                className="cf-cta-btn-card cf-font-display w-full mt-5 inline-flex items-center justify-center px-5 py-2.5 sm:py-3 rounded-[14px] font-extrabold text-[15.5px] sm:text-[17px] tracking-[-0.02em] text-center"
              >
                Bismillah daftar sekarang!
              </Link>

              {/* Micro-Trust Guarantee Note */}
              <p className="mt-4 text-center text-[12px] sm:text-[13px] font-medium text-[#656565] dark:text-[#9CA3AF] leading-relaxed">
                Akses langsung terbuka otomatis setelah bayar • QRIS, Transfer
                Bank &amp; E-Wallet
              </p>
            </div>
          </section>

          {/* ==============================================================
              SECTION 14: YANG SERING DITANYAIN. (FAQ — OBJECTION HANDLER SETELAH HARGA)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>FAQ!</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              Yang sering ditanyain.
            </h2>

            <p className="mt-4 text-[15px] sm:text-[17px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
              Biar makin yakin sebelum daftar, ini jawaban atas pertanyaan yang
              paling sering masuk:
            </p>

            <div className="cf-card w-full mt-6 p-5 sm:p-7">
              <div className="space-y-5">
                {/* Q1 */}
                <div className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-1" />
                  <div className="flex-1 flex flex-col items-start gap-2">
                    <h3 className="inline-block px-4 py-1.5 rounded-tl-[14px] rounded-tr-[14px] rounded-br-[14px] rounded-bl-none bg-[#272D39] dark:bg-[#2C3545] dark:border dark:border-white/15 text-[#FFFFFF] font-bold text-[14.5px] sm:text-[16px] leading-snug">
                      Gaptek &amp; belum pernah ngonten, bisa ikut?
                    </h3>
                    <p className="text-[14.5px] sm:text-[15.5px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
                      <strong className="font-bold">Bisa banget.</strong> Saya
                      pun awalnya mulai dari super gaptek. Semua materi disusun
                      pelan dari dasar pakai bahasa sehari-hari. Kalau mentok,
                      tinggal tanya langsung ke saya lewat WhatsApp.
                    </p>
                  </div>
                </div>

                {/* Q2 */}
                <div className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-1" />
                  <div className="flex-1 flex flex-col items-start gap-2">
                    <h3 className="inline-block px-4 py-1.5 rounded-tl-[14px] rounded-tr-[14px] rounded-br-[14px] rounded-bl-none bg-[#272D39] dark:bg-[#2C3545] dark:border dark:border-white/15 text-[#FFFFFF] font-bold text-[14.5px] sm:text-[16px] leading-snug">
                      Apakah beneran cukup 1x bayar?
                    </h3>
                    <p className="text-[14.5px] sm:text-[15.5px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
                      Benar, cukup{" "}
                      <strong className="font-bold">
                        sekali bayar di awal.
                      </strong>{" "}
                      Seluruh materi, 11 bonus spesial, dan semua update terbaru
                      di masa depan gratis seumur hidup tanpa biaya bulanan.
                    </p>
                  </div>
                </div>

                {/* Q3 */}
                <div className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-1" />
                  <div className="flex-1 flex flex-col items-start gap-2">
                    <h3 className="inline-block px-4 py-1.5 rounded-tl-[14px] rounded-tr-[14px] rounded-br-[14px] rounded-bl-none bg-[#272D39] dark:bg-[#2C3545] dark:border dark:border-white/15 text-[#FFFFFF] font-bold text-[14.5px] sm:text-[16px] leading-snug">
                      Apakah prakteknya bisa kalau cuma pakai HP?
                    </h3>
                    <p className="text-[14.5px] sm:text-[15.5px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
                      Insyaallah{" "}
                      <strong className="font-bold">bisa 100%.</strong> Mulai
                      dari riset konten, bikin aset visual faceless, sampai
                      jualan produk digital semuanya bisa dikerjakan cukup lewat
                      HP.
                    </p>
                  </div>
                </div>

                {/* Q4 */}
                <div className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-1" />
                  <div className="flex-1 flex flex-col items-start gap-2">
                    <h3 className="inline-block px-4 py-1.5 rounded-tl-[14px] rounded-tr-[14px] rounded-br-[14px] rounded-bl-none bg-[#272D39] dark:bg-[#2C3545] dark:border dark:border-white/15 text-[#FFFFFF] font-bold text-[14.5px] sm:text-[16px] leading-snug">
                      Bagaimana kalau follower IG saya masih 0?
                    </h3>
                    <p className="text-[14.5px] sm:text-[15.5px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
                      <strong className="font-bold">
                        Justru materi ini dirancang untuk akun baru!
                      </strong>{" "}
                      Kedua akun saya juga berawal dari{" "}
                      <strong className="font-bold">0 follower,</strong> karena
                      yang penting pola hook &amp; distribusinya tepat, bukan
                      nunggu ramai dulu.
                    </p>
                  </div>
                </div>

                {/* Q5 */}
                <div className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-1" />
                  <div className="flex-1 flex flex-col items-start gap-2">
                    <h3 className="inline-block px-4 py-1.5 rounded-tl-[14px] rounded-tr-[14px] rounded-br-[14px] rounded-bl-none bg-[#272D39] dark:bg-[#2C3545] dark:border dark:border-white/15 text-[#FFFFFF] font-bold text-[14.5px] sm:text-[16px] leading-snug">
                      Habis bayar, akses materinya kapan diterima?
                    </h3>
                    <p className="text-[14.5px] sm:text-[15.5px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
                      <strong className="font-bold">
                        Langsung aktif otomatis detik itu juga!
                      </strong>{" "}
                      Begitu pembayaran via QRIS, Virtual Account Bank, atau
                      E-Wallet berhasil, kamu otomatis masuk ke Ruang Belajar
                      untuk akses materi, 11 bonus, &amp; link WA bimbingan.
                    </p>
                  </div>
                </div>

                {/* Q6 */}
                <div className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-1" />
                  <div className="flex-1 flex flex-col items-start gap-2">
                    <h3 className="inline-block px-4 py-1.5 rounded-tl-[14px] rounded-tr-[14px] rounded-br-[14px] rounded-bl-none bg-[#272D39] dark:bg-[#2C3545] dark:border dark:border-white/15 text-[#FFFFFF] font-bold text-[14.5px] sm:text-[16px] leading-snug">
                      Apakah pemula beneran punya peluang berhasil?
                    </h3>
                    <p className="text-[14.5px] sm:text-[15.5px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.55]">
                      Hasil tiap orang tentu kembali pada konsistensi ikhtiar
                      dan izin Allah SWT. Tapi di sini{" "}
                      <strong className="font-bold">
                        kamu nggak dibiarkan jalan sendirian:
                      </strong>{" "}
                      selain contekan pola akun 375RB+ followers &amp; roadmap
                      30 hari, kamu dapat{" "}
                      <strong className="font-bold">
                        Bimbingan Private 1-on-1 WhatsApp
                      </strong>{" "}
                      plus{" "}
                      <strong className="font-bold">
                        7 produk siap jual (PLR)
                      </strong>{" "}
                      agar modalmu bisa cepat kembali.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* ==============================================================
              SECTION 15: MULAI SEKARANG (URGENCY CLOSING + 3 ARROWS + FINAL CTA)
             ============================================================== */}
          <section className="w-full flex flex-col items-start text-left">
            <SectionEyebrow>Mulai sekarang</SectionEyebrow>

            <h2 className="cf-font-display cf-heading-shadow mt-4 text-[28px] sm:text-[42px] font-extrabold text-[#272D39] dark:text-white tracking-[-0.03em] leading-[1.1] sm:leading-[1.08]">
              <span className="block">Kenapa harus ambil</span>
              <span className="block">hari ini, bukan nanti?</span>
            </h2>

            <div className="cf-card w-full mt-6 p-5 sm:p-7">
              <ul className="space-y-3.5 text-[14.5px] sm:text-[16px] text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Makin ditunda, makin tertinggal:
                    </strong>{" "}
                    orang lain sudah mulai bangun aset kontennya hari ini,
                    sementara kamu masih di titik yang sama.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Cepat balik modal lewat hak PLR:
                    </strong>{" "}
                    dari 7 bonus produk siap jual, laku ke 2 pembeli saja modal{" "}
                    {priceLabelShort} kamu langsung kembali 100%.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Bisa langsung praktek malam ini:
                    </strong>{" "}
                    cukup luangkan 1-2 jam sepulang kerja hanya lewat HP, tanpa
                    ganggu pekerjaan utama.
                  </span>
                </li>
                <li className="flex items-start gap-3">
                  <OliveCheckCircle className="mt-0.5" />
                  <span>
                    <strong className="font-bold">
                      Promo {valueBreakdown.discountLabel} &amp; 11 Bonus lengkap
                    </strong>{" "}
                    bisa ditutup atau kembali ke harga normal sewaktu-waktu
                    tanpa pemberitahuan.
                  </span>
                </li>
              </ul>
            </div>

            <div className="cf-dashed-box w-full mt-6 px-5 sm:px-7 py-4 flex items-center gap-3.5">
              <OliveCheckCircle />
              <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                Panduan lengkap, produk siap jual, dan bimbingan private sudah
                menunggumu.{" "}
                <strong className="font-bold">
                  Waktu terbaik untuk mulai mengubah kondisi hari ini adalah
                  sekarang!
                </strong>
              </p>
            </div>

            {/* 3 Hand-Drawn Black Arrows Pointing to Final CTA */}
            <div className="w-full mt-9 flex flex-col items-center text-center">
              <div className="flex items-end justify-center gap-6 sm:gap-10 mb-5 select-none">
                {/* Left Arrow (↘) */}
                <span className="inline-flex translate-y-1.5" aria-hidden="true">
                  <svg
                    viewBox="0 0 72 90"
                    fill="none"
                    className="cf-arrow-left w-[44px] sm:w-[54px] h-auto text-[#000000] dark:text-[#E5E7EB]"
                  >
                    <path
                      d="M11 10L54 74"
                      stroke="currentColor"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M31 71L55 76L59 51"
                      stroke="currentColor"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>

                {/* Center Arrow (↓) */}
                <span
                  className="inline-flex -translate-y-2"
                  aria-hidden="true"
                >
                  <svg
                    viewBox="0 0 52 96"
                    fill="none"
                    className="cf-arrow-center w-[32px] sm:w-[38px] h-auto text-[#000000] dark:text-[#E5E7EB]"
                  >
                    <path
                      d="M26 7V82"
                      stroke="currentColor"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M10 64L26 84L42 64"
                      stroke="currentColor"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>

                {/* Right Arrow (↙) */}
                <span className="inline-flex translate-y-1.5" aria-hidden="true">
                  <svg
                    viewBox="0 0 72 90"
                    fill="none"
                    className="cf-arrow-right w-[44px] sm:w-[54px] h-auto text-[#000000] dark:text-[#E5E7EB]"
                  >
                    <path
                      d="M61 10L18 74"
                      stroke="currentColor"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                    />
                    <path
                      d="M13 51L17 76L41 71"
                      stroke="currentColor"
                      strokeWidth="5.4"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </span>
              </div>

              {/* Final CTA Button */}
              <Link
                prefetch={true}
                href={CHECKOUT_HREF}
                className="cf-cta-btn cf-font-display inline-flex items-center justify-center w-auto px-6 sm:px-9 py-2.5 sm:py-3.5 rounded-[15px] font-extrabold text-[17px] sm:text-[20px] tracking-[-0.02em] text-center"
              >
                Bismillah daftar sekarang!
              </Link>

              <div className="cf-dashed-box w-full mt-7 px-5 sm:px-7 py-4 flex items-center gap-3.5 text-left">
                <OliveCheckCircle />
                <p className="text-[14px] sm:text-[16px] font-normal text-[#272D39] dark:text-[#E5E7EB] leading-[1.5]">
                  Pembayaran aman otomatis.{" "}
                  <strong className="font-bold">
                    Langsung akses Ruang Belajar &amp; Bimbingan WA
                  </strong>{" "}
                  begitu transaksi selesai.
                </p>
              </div>
            </div>
          </section>
        </main>

        {/* Bottom Footer Matching Homepage Social Pill */}
        <GuestSocialFooterContent />
      </div>
    </CuanFacelessScrollContainer>
  );
}
