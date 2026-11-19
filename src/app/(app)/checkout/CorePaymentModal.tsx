"use client";

import React, { useState, useEffect } from "react";
import {
  X,
  Download,
  ExternalLink,
  RefreshCw,
  Clock,
  ShieldCheck,
  CheckCircle2,
  Loader2,
  ChevronDown,
  ChevronUp,
  Smartphone,
  QrCode,
} from "lucide-react";
import { PAYMENT_METHODS, CorePaymentPayload } from "@/lib/payment-calc";

interface CorePaymentModalProps {
  payment: CorePaymentPayload;
  itemName: string;
  timeLeft: string;
  formatRupiah: (num: number) => string;
  onClose: () => void;
  onCheckStatus: () => Promise<"SUCCESS" | "PENDING" | "FAILED">;
  onCancelOrder: () => Promise<void>;
  isCancelLoading: boolean;
}

export default function CorePaymentModal({
  payment,
  itemName,
  timeLeft,
  formatRupiah,
  onClose,
  onCheckStatus,
  onCancelOrder,
  isCancelLoading,
}: CorePaymentModalProps) {
  const isGopay = payment.paymentMethodKey === "GOPAY";
  const isQris = payment.paymentMethodKey === "QRIS";
  const methodDef = PAYMENT_METHODS[payment.paymentMethodKey];
  const methodLogo = methodDef?.iconUrls?.[0];

  const [localQrDataUrl, setLocalQrDataUrl] = useState<string | null>(payment.qrDataUrl || null);
  const [imgSrc, setImgSrc] = useState<string | null>(
    payment.qrDataUrl || payment.qrImageUrl || payment.qrFallbackImageUrl || null
  );
  const [imgLoaded, setImgLoaded] = useState<boolean>(Boolean(payment.qrDataUrl));
  const [imgErrorCount, setImgErrorCount] = useState(0);
  const [isChecking, setIsChecking] = useState(false);
  const [checkHint, setCheckHint] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  const [downloadSuccess, setDownloadSuccess] = useState(false);
  const [showGuide, setShowGuide] = useState(false);

  // Sync when payment payload updates (e.g. sessionStorage restore or new order)
  useEffect(() => {
    setLocalQrDataUrl(payment.qrDataUrl || null);
    setImgSrc(payment.qrDataUrl || payment.qrImageUrl || payment.qrFallbackImageUrl || null);
    setImgLoaded(Boolean(payment.qrDataUrl));
    setImgErrorCount(0);
    setCheckHint(null);
  }, [payment.orderId, payment.qrDataUrl, payment.qrImageUrl, payment.qrFallbackImageUrl]);

  // Client-side instant fallback if qrString exists without pre-rendered qrDataUrl
  useEffect(() => {
    let active = true;
    if (!localQrDataUrl && payment.qrString) {
      import("qrcode")
        .then((QRCode) =>
          QRCode.toDataURL(payment.qrString!, {
            width: 360,
            margin: 2,
            errorCorrectionLevel: "M",
            color: { dark: "#000000", light: "#FFFFFF" },
          })
        )
        .then((url) => {
          if (!active) return;
          setLocalQrDataUrl(url);
          setImgSrc(url);
          setImgLoaded(true);
        })
        .catch(() => {});
    }
    return () => {
      active = false;
    };
  }, [localQrDataUrl, payment.qrString]);

  const handleImageError = () => {
    if (imgErrorCount === 0 && payment.qrFallbackImageUrl && imgSrc !== payment.qrFallbackImageUrl) {
      setImgErrorCount(1);
      setImgSrc(payment.qrFallbackImageUrl);
    } else {
      setImgLoaded(true);
    }
  };

  const handleManualCheck = async () => {
    setIsChecking(true);
    setCheckHint(null);
    try {
      const status = await onCheckStatus();
      if (status === "PENDING") {
        setCheckHint("Pembayaran belum terdeteksi. Jika Anda baru saja membayar, tunggu 3–5 detik lalu cek kembali.");
      }
    } finally {
      setIsChecking(false);
    }
  };

  const handleDownloadQr = async () => {
    const shortId = payment.orderId.slice(-8).toUpperCase();
    // If we have a crisp local PNG Data URL, render a clean branded QRIS card via Canvas (zero CORS issues)
    if (localQrDataUrl) {
      setIsDownloading(true);
      try {
        const canvas = document.createElement("canvas");
        const W = 640;
        const H = 820;
        canvas.width = W;
        canvas.height = H;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          // Pure white background
          ctx.fillStyle = "#FFFFFF";
          ctx.fillRect(0, 0, W, H);

          // Subtle orange top accent bar
          ctx.fillStyle = "#F97316";
          ctx.fillRect(0, 0, W, 12);

          // Title
          ctx.fillStyle = "#0F172A";
          ctx.font = "bold 30px -apple-system, BlinkMacSystemFont, sans-serif";
          ctx.textAlign = "center";
          ctx.fillText(isQris ? "QRIS • ruangcreativemuslim" : "GoPay • ruangcreativemuslim", W / 2, 72);

          // Subtitle
          ctx.fillStyle = "#64748B";
          ctx.font = "500 20px -apple-system, BlinkMacSystemFont, sans-serif";
          ctx.fillText("Scan menggunakan m-Banking atau E-Wallet", W / 2, 108);

          // Draw crisp QR Code
          const qrImg = new Image();
          await new Promise<void>((resolve, reject) => {
            qrImg.onload = () => resolve();
            qrImg.onerror = () => reject(new Error("QR image load failed"));
            qrImg.src = localQrDataUrl;
          });

          const qrSize = 460;
          const qrX = (W - qrSize) / 2;
          const qrY = 140;

          // Subtle border around QR
          ctx.strokeStyle = "#E2E8F0";
          ctx.lineWidth = 2;
          ctx.strokeRect(qrX - 14, qrY - 14, qrSize + 28, qrSize + 28);
          ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

          // Amount
          ctx.fillStyle = "#64748B";
          ctx.font = "600 18px -apple-system, BlinkMacSystemFont, sans-serif";
          ctx.fillText("TOTAL PEMBAYARAN", W / 2, 660);

          ctx.fillStyle = "#EA580C";
          ctx.font = "bold 38px -apple-system, BlinkMacSystemFont, sans-serif";
          ctx.fillText(`Rp ${formatRupiah(payment.grossAmount)}`, W / 2, 708);

          // Order ID & footer note
          ctx.fillStyle = "#94A3B8";
          ctx.font = "500 17px monospace";
          ctx.fillText(`Order #${shortId} • Berlaku 15 menit`, W / 2, 756);

          const dataUrl = canvas.toDataURL("image/png");
          const link = document.createElement("a");
          link.href = dataUrl;
          link.download = `${isQris ? "QRIS" : "GoPay"}-ruangcreativemuslim-${shortId}.png`;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
          setDownloadSuccess(true);
          setTimeout(() => setDownloadSuccess(false), 2500);
          setIsDownloading(false);
          return;
        }
      } catch {
        // Fallback below to direct local data URL download
      }

      const fallbackLink = document.createElement("a");
      fallbackLink.href = localQrDataUrl;
      fallbackLink.download = `${isQris ? "QRIS" : "GoPay"}-ruangcreativemuslim-${shortId}.png`;
      document.body.appendChild(fallbackLink);
      fallbackLink.click();
      document.body.removeChild(fallbackLink);
      setDownloadSuccess(true);
      setTimeout(() => setDownloadSuccess(false), 2500);
      setIsDownloading(false);
      return;
    }

    // Fallback when only external Midtrans URL is available
    if (imgSrc) {
      window.open(imgSrc, "_blank", "noopener,noreferrer");
    }
  };

  // Detect urgent countdown (< 2 minutes)
  const isUrgent = (() => {
    if (!timeLeft || timeLeft === "..." || timeLeft === "EXPIRED") return false;
    const parts = timeLeft.split(":").map(Number);
    if (parts.length === 2 && !isNaN(parts[0])) return parts[0] < 2;
    return false;
  })();

  const shortOrderId = payment.orderId.slice(-8).toUpperCase();

  return (
    <div className="fixed inset-0 z-[150] flex items-center justify-center p-3 sm:p-4 bg-black/65 backdrop-blur-sm animate-in fade-in duration-200">
      <div className="bg-white dark:bg-[#141B31] rounded-3xl shadow-2xl w-full max-w-md overflow-hidden flex flex-col max-h-[92vh] animate-in zoom-in-95 duration-200 border border-gray-200 dark:border-[#2C3246]">
        {/* Header */}
        <div className="px-5 py-3.5 border-b border-gray-100 dark:border-[#2C3246] flex items-center justify-between shrink-0 bg-gray-50/70 dark:bg-[#0F172A]/80">
          <div className="flex items-center gap-2.5">
            {methodLogo ? (
              <div className="bg-white px-2 py-1 rounded-lg border border-gray-200/80 shadow-2xs flex items-center justify-center">
                <img src={methodLogo} alt={methodDef?.name || payment.paymentMethodKey} className="h-4 w-auto object-contain" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-lg bg-orange-500/10 text-orange-500 flex items-center justify-center">
                <QrCode className="w-4 h-4" />
              </div>
            )}
            <div>
              <h3 className="font-extrabold text-sm text-gray-900 dark:text-white leading-tight">
                {isQris ? "Pembayaran QRIS" : "Pembayaran GoPay"}
              </h3>
              <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold flex items-center gap-1">
                <ShieldCheck className="w-3 h-3" /> Verifikasi Instan & Otomatis
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 hover:bg-gray-200/70 dark:hover:bg-[#1f2947] rounded-full transition-colors text-gray-500 dark:text-gray-400"
            aria-label="Tutup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="p-5 overflow-y-auto space-y-4">
          {/* Amount & Countdown Strip */}
          <div className="flex items-center justify-between gap-3 bg-gray-50 dark:bg-[#0F172A] border border-gray-200/80 dark:border-[#2C3246] rounded-2xl px-4 py-3">
            <div className="min-w-0">
              <p className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                Total Tagihan
              </p>
              <p className="text-xl font-black text-gray-900 dark:text-white tracking-tight">
                Rp {formatRupiah(payment.grossAmount)}
              </p>
              <p className="text-[11px] text-gray-500 dark:text-gray-400 truncate max-w-[200px]">
                {itemName} • <span className="font-mono">#{shortOrderId}</span>
              </p>
            </div>
            <div
              className={`shrink-0 flex flex-col items-end px-3 py-1.5 rounded-xl border ${
                isUrgent
                  ? "bg-red-50 dark:bg-red-950/40 border-red-200 dark:border-red-900/60 text-red-600 dark:text-red-400"
                  : "bg-orange-50 dark:bg-orange-950/30 border-orange-200/80 dark:border-orange-900/50 text-orange-600 dark:text-orange-400"
              }`}
            >
              <span className="text-[9px] font-bold uppercase tracking-wider flex items-center gap-1">
                <Clock className="w-2.5 h-2.5" /> Batas Waktu
              </span>
              <span className="font-mono font-black text-base tracking-wider leading-tight">
                {timeLeft || "15:00"}
              </span>
            </div>
          </div>

          {/* GoPay Direct App Deeplink Button (Primary CTA for GoPay Mobile users) */}
          {isGopay && payment.deeplinkUrl && (
            <div className="space-y-2">
              <a
                href={payment.deeplinkUrl}
                className="w-full py-3.5 px-4 rounded-xl bg-[#00AED6] hover:bg-[#0096b8] active:scale-[0.99] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-md shadow-[#00AED6]/25 transition-all"
              >
                <Smartphone className="w-4 h-4" />
                <span>Buka Aplikasi GoPay / Gojek</span>
                <ExternalLink className="w-3.5 h-3.5 opacity-80" />
              </a>
              <p className="text-[11px] text-center text-gray-500 dark:text-gray-400">
                Pengguna HP? Klik tombol di atas untuk bayar langsung tanpa scan QR.
              </p>
            </div>
          )}

          {/* Divider for GoPay when both Deeplink and QR are available */}
          {isGopay && payment.deeplinkUrl && imgSrc && (
            <div className="flex items-center gap-3">
              <div className="flex-1 h-px bg-gray-200 dark:bg-[#2C3246]" />
              <span className="text-[10px] font-bold uppercase tracking-wider text-gray-400 dark:text-gray-500">
                atau scan QR dari HP lain
              </span>
              <div className="flex-1 h-px bg-gray-200 dark:bg-[#2C3246]" />
            </div>
          )}

          {/* QR Code Card (Always clean white card so cameras scan reliably even in Dark Mode!) */}
          {imgSrc && (
            <div className="bg-white rounded-2xl border-2 border-gray-100 dark:border-white/10 p-4 flex flex-col items-center text-center shadow-xs">
              <div className="flex items-center justify-between w-full mb-2 px-1">
                <span className="text-[11px] font-extrabold text-gray-800 tracking-tight">
                  ruangcreativemuslim
                </span>
                <span className="text-[10px] font-bold text-gray-400 uppercase">
                  {isQris ? "QRIS Dinamis" : "GoPay QR"}
                </span>
              </div>

              <div className="relative w-[220px] h-[220px] sm:w-[236px] sm:h-[236px] flex items-center justify-center rounded-xl bg-white p-1.5 border border-gray-100">
                {!imgLoaded && (
                  <div className="absolute inset-0 rounded-xl bg-gray-100 animate-pulse flex flex-col items-center justify-center gap-2 text-gray-400">
                    <Loader2 className="w-6 h-6 animate-spin text-orange-500" />
                    <span className="text-[11px] font-semibold">Memuat QR...</span>
                  </div>
                )}
                <img
                  src={imgSrc}
                  alt={isQris ? "QRIS Payment Code" : "GoPay QR Code"}
                  onLoad={() => setImgLoaded(true)}
                  onError={handleImageError}
                  className={`w-full h-full object-contain transition-opacity duration-200 ${
                    imgLoaded ? "opacity-100" : "opacity-0"
                  }`}
                />
              </div>

              <p className="text-[11px] text-gray-500 mt-2.5 leading-snug max-w-[260px]">
                {isQris
                  ? "Bisa di-scan pakai semua m-Banking (BCA, Mandiri, BRI, BNI, BSI) & E-Wallet (GoPay, OVO, DANA, ShopeePay)."
                  : "Buka aplikasi GoPay / Gojek di HP Anda lalu scan QR di atas."}
              </p>

              {/* Download QRIS Button */}
              <button
                type="button"
                onClick={handleDownloadQr}
                disabled={isDownloading}
                className="mt-3 w-full py-2.5 px-4 rounded-xl bg-orange-50 hover:bg-orange-100 active:scale-[0.99] text-orange-600 border border-orange-200 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                {downloadSuccess ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                    <span className="text-emerald-700">QR Berhasil Disimpan!</span>
                  </>
                ) : isDownloading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Menyiapkan Gambar...</span>
                  </>
                ) : (
                  <>
                    <Download className="w-4 h-4" />
                    <span>{isQris ? "Download QRIS (Simpan ke Galeri)" : "Simpan / Buka Gambar QR"}</span>
                  </>
                )}
              </button>
            </div>
          )}

          {/* Live Polling Indicator */}
          <div className="flex items-center justify-center gap-2 text-xs text-gray-500 dark:text-gray-400 py-0.5">
            <span className="relative flex h-2 w-2">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
              <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500" />
            </span>
            <span>Menunggu pembayaran — status terdeteksi otomatis</span>
          </div>

          {checkHint && (
            <div className="text-xs text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/30 border border-amber-200/80 dark:border-amber-900/50 rounded-xl px-3.5 py-2.5 text-center leading-relaxed">
              {checkHint}
            </div>
          )}

          {/* Collapsible Payment Guide */}
          <div className="border border-gray-200/80 dark:border-[#2C3246] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowGuide((v) => !v)}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-bold text-gray-700 dark:text-gray-300 bg-gray-50/70 dark:bg-[#0F172A]/60 hover:bg-gray-100/70 dark:hover:bg-[#0F172A] transition-colors cursor-pointer"
            >
              <span>Cara Bayar {isQris ? "QRIS" : "GoPay"}</span>
              {showGuide ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
            {showGuide && (
              <ol className="px-4 py-3 text-[11px] text-gray-600 dark:text-gray-400 space-y-1.5 list-decimal list-inside bg-white dark:bg-[#141B31] border-t border-gray-100 dark:border-[#2C3246]">
                {isQris ? (
                  <>
                    <li>Klik <strong>Download QRIS</strong> (atau screenshot layar ini) jika membayar di HP yang sama.</li>
                    <li>Buka aplikasi <strong>m-Banking</strong> atau <strong>E-Wallet</strong> pilihan Anda, lalu pilih menu <strong>QRIS / Scan</strong>.</li>
                    <li>Pilih ikon <strong>Galeri</strong> untuk upload gambar QRIS (atau langsung scan dari HP lain).</li>
                    <li>Pastikan nominal <strong>Rp {formatRupiah(payment.grossAmount)}</strong> sesuai, lalu selesaikan pembayaran. Akses akan aktif otomatis!</li>
                  </>
                ) : (
                  <>
                    <li>Di HP: klik tombol <strong>Buka Aplikasi GoPay / Gojek</strong> di atas. Di Laptop: scan QR Code lewat aplikasi GoPay/Gojek.</li>
                    <li>Periksa nominal <strong>Rp {formatRupiah(payment.grossAmount)}</strong> dan konfirmasi dengan PIN GoPay Anda.</li>
                    <li>Setelah selesai, kembali ke halaman ini — akses materi akan langsung terbuka otomatis.</li>
                  </>
                )}
              </ol>
            )}
          </div>

          {/* Action Buttons */}
          <div className="space-y-2 pt-1">
            <button
              type="button"
              onClick={handleManualCheck}
              disabled={isChecking || isCancelLoading}
              className="w-full py-3 px-4 rounded-xl bg-[#f97316] hover:bg-[#ea580c] text-white font-bold text-sm flex items-center justify-center gap-2 shadow-sm shadow-orange-500/20 transition-all disabled:opacity-60 cursor-pointer"
            >
              {isChecking ? <Loader2 className="w-4 h-4 animate-spin" /> : <RefreshCw className="w-4 h-4" />}
              <span>{isChecking ? "Memeriksa Status..." : "Saya Sudah Bayar (Cek Status)"}</span>
            </button>

            <button
              type="button"
              onClick={onCancelOrder}
              disabled={isCancelLoading || isChecking}
              className="w-full py-2.5 px-4 rounded-xl text-xs font-bold text-gray-500 hover:text-red-600 dark:text-gray-400 dark:hover:text-red-400 hover:bg-red-50/70 dark:hover:bg-red-950/20 transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
            >
              {isCancelLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : null}
              <span>Batalkan &amp; Ganti Metode Pembayaran</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
