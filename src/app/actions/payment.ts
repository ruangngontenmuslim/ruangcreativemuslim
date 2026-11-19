"use server";

import prisma from "@/lib/prisma";
import { auth } from "@/auth";
import { snap, coreApi, isProduction } from "@/lib/midtrans";
import { revalidatePath, revalidateTag } from "next/cache";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { calculatePaymentFees, PAYMENT_METHODS, PaymentMethodKey, CorePaymentPayload } from "@/lib/payment-calc";
import { mergePricingConfig } from "@/lib/pricing-packages";
import { calculateSubscriptionFulfillment, isVoucherApplicable } from "@/lib/subscription-utils";
import { isAdminEmail } from "@/lib/admin";

async function generateQrDataUrl(qrString?: string | null): Promise<string | null> {
  if (!qrString) return null;
  try {
    return await QRCode.toDataURL(qrString, {
      width: 360,
      margin: 2,
      errorCorrectionLevel: "M",
      color: { dark: "#000000", light: "#FFFFFF" },
    });
  } catch (e) {
    console.error("Failed to generate local QR data URL:", e);
    return null;
  }
}

function extractCoreActions(actions?: any[]) {
  if (!Array.isArray(actions)) {
    return {
      qrImageUrl: null as string | null,
      qrFallbackImageUrl: null as string | null,
      deeplinkUrl: null as string | null,
    };
  }
  const v2 = actions.find((a) => a?.name === "generate-qr-code-v2")?.url || null;
  const v1 = actions.find((a) => a?.name === "generate-qr-code")?.url || null;
  const deeplink = actions.find((a) => a?.name === "deeplink-redirect")?.url || null;
  return {
    qrImageUrl: v2 || v1,
    qrFallbackImageUrl: v2 && v1 ? v1 : null,
    deeplinkUrl: deeplink,
  };
}

export async function createCheckoutToken(data: { 
  type: string, 
  productId?: string, 
  paymentMethodKey: PaymentMethodKey,
  customerName: string,
  customerEmail: string,
  customerPhone: string,
  addonIds?: string[],
  voucherCode?: string,
  discountAmount?: number,
  origin?: string
}) {
  try {
    const session = await auth();
    if (!session?.user?.id) {
      return { success: false, error: "Silakan login terlebih dahulu untuk melanjutkan pembayaran." };
    }

    if (!data.paymentMethodKey || !PAYMENT_METHODS[data.paymentMethodKey]) {
      return { success: false, error: "Metode pembayaran tidak valid." };
    }

    if (!process.env.MIDTRANS_SERVER_KEY || process.env.MIDTRANS_SERVER_KEY === 'SB-Mid-server-YOUR_SERVER_KEY') {
      return {
        success: false,
        error: "Kunci akses pembayaran (MIDTRANS_SERVER_KEY) belum disetel di server. Silakan hubungi admin."
      };
    }

    if (data.type === "EBOOK" && !data.productId) {
      return { success: false, error: "ID Produk diperlukan untuk pembelian buku digital." };
    }

    const userId = session.user.id;
    const cleanVoucherCode = data.voucherCode?.trim() ? data.voucherCode.trim().toUpperCase() : null;
    const needsPricingSetting = data.type !== "EBOOK" || Boolean(cleanVoucherCode);
    const hasAddons = Boolean(data.addonIds && data.addonIds.length > 0);

    // 1x parallel DB round-trip (eliminates 5-6 sequential cross-region queries)
    const [user, product, pricingSetting, addons, voucher] = await Promise.all([
      prisma.user.findUnique({
        where: { id: userId },
        select: { id: true, name: true, email: true, phone: true },
      }),
      data.type === "EBOOK" && data.productId
        ? prisma.digitalProduct.findUnique({
            where: { id: data.productId },
            select: { id: true, title: true, slug: true, price: true, isActive: true },
          })
        : Promise.resolve(null),
      needsPricingSetting
        ? prisma.appSetting.findUnique({ where: { key: "PRICING_PACKAGES" } })
        : Promise.resolve(null),
      hasAddons
        ? prisma.digitalProduct.findMany({
            where: { id: { in: data.addonIds! }, isActive: true },
            select: { id: true, price: true },
          })
        : Promise.resolve([]),
      cleanVoucherCode
        ? prisma.voucher.findFirst({
            where: { code: cleanVoucherCode, isActive: true },
          })
        : Promise.resolve(null),
    ]);

    if (!user) {
      return { success: false, error: "Akun pengguna tidak ditemukan." };
    }

    let baseAmount = 0;
    let productPrice = 0;
    let targetPkgPrice = 0;
    let orderName = "";
    let resolvedPricingConfig: any = null;

    if (pricingSetting?.value) {
      try {
        resolvedPricingConfig = JSON.parse(pricingSetting.value);
      } catch {}
    }

    if (data.type === "EBOOK") {
      if (!product || !product.isActive) {
        return { success: false, error: "Produk tidak ditemukan atau sedang tidak aktif." };
      }

      if ((!product.price || product.price <= 0) && (!data.addonIds || data.addonIds.length === 0)) {
        return { success: false, error: "Produk ini gratis, silakan gunakan tombol klaim gratis di checkout." };
      }

      baseAmount = product.price;
      productPrice = product.price;
      orderName = `E-Book: ${product.title}`;
    } else {
      const pricingConfig = mergePricingConfig(resolvedPricingConfig);
      resolvedPricingConfig = pricingConfig;
      const targetPkg = pricingConfig[data.type] || pricingConfig.packages?.[data.type];

      if (targetPkg) {
        if (targetPkg.isActive === false) {
          return { success: false, error: "Paket langganan ini sedang dinonaktifkan." };
        }
        targetPkgPrice = targetPkg.price;
        baseAmount = targetPkg.price;
        orderName = targetPkg.name;
      } else {
        return { success: false, error: "Harga paket langganan tidak ditemukan." };
      }
    }

    if (addons.length > 0) {
      addons.forEach((addon) => {
        baseAmount += addon.price || 0;
      });
    }

    let verifiedDiscountAmount = 0;
    let verifiedVoucherCode: string | undefined = undefined;

    if (voucher && isVoucherApplicable(voucher, data.type, data.productId, resolvedPricingConfig)) {
      verifiedVoucherCode = voucher.code;
      const mainItemPrice = data.type === "EBOOK" ? productPrice : targetPkgPrice;

      // Discount applies to the main product base price only (not addon upsells)
      if (voucher.discountType === "PERCENTAGE") {
        verifiedDiscountAmount = Math.floor((mainItemPrice * voucher.discountValue) / 100);
      } else {
        verifiedDiscountAmount = voucher.discountValue;
      }
      verifiedDiscountAmount = Math.min(verifiedDiscountAmount, Math.max(0, baseAmount - 1000));
      baseAmount = Math.max(1000, baseAmount - verifiedDiscountAmount);
    }

    const { grossAmount, adminFee } = calculatePaymentFees(baseAmount, data.paymentMethodKey);
    const paymentMethod = PAYMENT_METHODS[data.paymentMethodKey];

    // Create the new Order first so we get order.id immediately;
    // then run pending cleanup + phone update IN PARALLEL with Midtrans API call!
    const order = await prisma.order.create({
      data: {
        userId,
        orderType: data.type,
        digitalProductId: data.productId,
        addonIds: data.addonIds || [],
        voucherCode: verifiedVoucherCode,
        discountAmount: verifiedDiscountAmount,
        amount: grossAmount,
        status: "PENDING",
        paymentMethod: data.paymentMethodKey,
      },
    });

    const isShortExpiry = ['QRIS', 'GOPAY', 'SHOPEEPAY', 'OVO', 'DANA'].includes(data.paymentMethodKey);
    const expiryDurationMinutes = isShortExpiry ? 15 : 24 * 60;
    const calculatedExpiryTime = new Date(order.createdAt.getTime() + expiryDurationMinutes * 60 * 1000).toISOString();

    let baseUrl = data.origin;
    if (!baseUrl) {
      try {
        const h = await headers();
        const host = h.get("x-forwarded-host") || h.get("host");
        const proto = h.get("x-forwarded-proto") || "https";
        if (host) {
          baseUrl = `${proto}://${host}`;
        }
      } catch {}
    }
    if (!baseUrl) {
      baseUrl = process.env.NEXTAUTH_URL || process.env.NEXT_PUBLIC_APP_URL || "https://ruangcreativemuslim.com";
    }
    baseUrl = baseUrl.replace(/\/$/, "");

    let finishRedirectUrl = `${baseUrl}/ruang-belajar?order_id=${order.id}`;
    if (data.type === "EBOOK") {
      if (product?.slug) {
        finishRedirectUrl = `${baseUrl}/ruang-belajar/${product.slug}?order_id=${order.id}`;
      }
    } else if (data.type.toUpperCase().includes("RISET")) {
      finishRedirectUrl = `${baseUrl}/ruang-riset?order_id=${order.id}`;
    } else if (data.type.toUpperCase().includes("AUTO")) {
      finishRedirectUrl = `${baseUrl}/ruang-automation?order_id=${order.id}`;
    } else if (data.type.toUpperCase().includes("TOOLS") || data.type.toUpperCase().includes("PLUS")) {
      finishRedirectUrl = `${baseUrl}/ruang-ngonten?order_id=${order.id}`;
    }

    const checkoutResumeUrl = `${baseUrl}/checkout?type=${encodeURIComponent(data.type)}${
      data.productId ? `&productId=${encodeURIComponent(data.productId)}` : ""
    }`;

    const customerDetails = {
      first_name: data.customerName || user.name || "Customer",
      email: data.customerEmail || user.email,
      phone: data.customerPhone || user.phone || "",
    };

    const itemDetails = [
      {
        id: String(data.type === "EBOOK" ? data.productId : data.type).slice(0, 50),
        price: baseAmount,
        quantity: 1,
        name: orderName.slice(0, 50),
      },
      {
        id: "FEE_ADMIN",
        price: adminFee,
        quantity: 1,
        name: "Biaya Layanan",
      },
    ];

    const snapParameter: any = {
      transaction_details: {
        order_id: order.id,
        gross_amount: grossAmount,
      },
      customer_details: customerDetails,
      item_details: itemDetails,
      enabled_payments: paymentMethod.enabled,
      ...(data.paymentMethodKey === "GOPAY"
        ? {
            gopay: {
              enable_callback: true,
              callback_url: finishRedirectUrl,
            },
          }
        : {}),
      expiry: {
        unit: isShortExpiry ? "minute" : "hour",
        duration: isShortExpiry ? 15 : 24,
      },
      callbacks: {
        finish: finishRedirectUrl,
        error: finishRedirectUrl,
        pending: finishRedirectUrl,
      },
    };

    // Run non-blocking DB housekeeping in parallel with Midtrans charge
    const housekeepingPromise = Promise.all([
      prisma.order
        .updateMany({
          where: {
            userId,
            status: "PENDING",
            id: { not: order.id },
          },
          data: { status: "FAILED" },
        })
        .catch((e) => console.warn("Pending order cleanup warning:", e)),
      data.customerPhone && user.phone !== data.customerPhone
        ? prisma.user
            .update({
              where: { id: userId },
              data: { phone: data.customerPhone },
            })
            .catch((e) => console.warn("Phone update warning:", e))
        : Promise.resolve(null),
    ]);

    // Core API (/v2/charge) requires separate Core API activation on Midtrans Production.
    // Opt-in via MIDTRANS_USE_CORE_API="true" so Snap-only accounts never waste ~1s hitting a rejected 402 call.
    const useCoreApiDirect =
      process.env.MIDTRANS_USE_CORE_API === "true" &&
      (data.paymentMethodKey === "QRIS" || data.paymentMethodKey === "GOPAY");

    if (useCoreApiDirect) {
      const coreParameter: any = {
        payment_type: data.paymentMethodKey === "QRIS" ? "qris" : "gopay",
        transaction_details: {
          order_id: order.id,
          gross_amount: grossAmount,
        },
        customer_details: customerDetails,
        item_details: itemDetails,
        ...(data.paymentMethodKey === "QRIS"
          ? { qris: { acquirer: "gopay" } }
          : {
              gopay: {
                enable_callback: true,
                callback_url: finishRedirectUrl,
              },
            }),
        custom_expiry: {
          expiry_duration: 15,
          unit: "minute",
        },
      };

      try {
        const [chargeRes] = await Promise.all([
          coreApi.charge(coreParameter),
          housekeepingPromise,
        ]);

        const statusCode = String(chargeRes?.status_code || "");
        const txId = chargeRes?.transaction_id || null;
        const qrString: string | null = chargeRes?.qr_string || null;
        const { qrImageUrl, qrFallbackImageUrl, deeplinkUrl } = extractCoreActions(chargeRes?.actions);

        if ((statusCode === "201" || statusCode === "200") && txId && (qrString || qrImageUrl || deeplinkUrl)) {
          const coreExpiryTime = normalizeMidtransExpiry(chargeRes?.expiry_time) || calculatedExpiryTime;

          // Generate local PNG QR data URL in parallel with persisting DB order metadata
          const [qrDataUrl] = await Promise.all([
            generateQrDataUrl(qrString),
            prisma.order.update({
              where: { id: order.id },
              data: {
                paymentUrl: checkoutResumeUrl,
                midtransId: txId,
              },
            }),
          ]);

          const corePayment: CorePaymentPayload = {
            orderId: order.id,
            paymentMethodKey: data.paymentMethodKey,
            grossAmount,
            expiryTime: coreExpiryTime,
            transactionId: txId,
            qrString,
            qrDataUrl,
            qrImageUrl,
            qrFallbackImageUrl,
            deeplinkUrl,
          };

          return {
            success: true,
            mode: "core" as const,
            token: null as string | null,
            orderId: order.id,
            expiryTime: coreExpiryTime,
            corePayment,
          };
        }

        console.warn("Core API returned unexpected payload, falling back to Snap:", {
          statusCode,
          hasTxId: Boolean(txId),
          hasQr: Boolean(qrString || qrImageUrl),
          hasDeeplink: Boolean(deeplinkUrl),
        });
      } catch (coreErr: any) {
        console.warn("Core API charge failed, automatically falling back to Snap:", coreErr?.message || coreErr);
        // Ensure housekeeping settles before fallback
        await housekeepingPromise;
      }
    }

    // Standard Snap flow (for Virtual Accounts, or automatic fallback if Core API fails)
    try {
      const [transaction] = await Promise.all([
        snap.createTransaction(snapParameter),
        housekeepingPromise,
      ]);

      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentUrl: transaction.redirect_url,
          midtransId: transaction.token,
        },
      });

      return {
        success: true,
        mode: "snap" as const,
        token: transaction.token,
        redirectUrl: transaction.redirect_url as string | null,
        orderId: order.id,
        expiryTime: calculatedExpiryTime,
        corePayment: null as CorePaymentPayload | null,
      };
    } catch (error: any) {
      console.error("Midtrans Error:", error?.message || error);
      let userMsg = "Gagal menyiapkan tagihan pembayaran untuk metode ini. Silakan coba metode pembayaran lain atau coba sesaat lagi.";
      const errMsg = error?.message || "";
      if (errMsg.includes("401") || errMsg.includes("Access denied") || errMsg.includes("Unauthorized")) {
        userMsg = "Koneksi gateway pembayaran belum sesuai dengan mode aktif (Sandbox/Production). Mohon periksa Server Key.";
      }
      return { success: false, error: userMsg };
    }
  } catch (error: any) {
    console.error("createCheckoutToken general error:", error);
    return {
      success: false,
      error: error?.message || "Terjadi kendala saat memproses tagihan pembayaran. Silakan coba lagi.",
    };
  }
}

export async function cancelPayment(orderId: string) {
  try {
    const session = await auth();
    if (!session?.user?.id) throw new Error("Unauthorized");

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order || order.userId !== session.user.id) return { success: false, message: "Order not found" };

    if (order.status === "SUCCESS") return { success: false, message: "Cannot cancel successful order" };

    try {
      await coreApi.transaction.cancel(orderId);
    } catch (midtransErr) {
      console.log("Midtrans cancel warning:", midtransErr);
      // Even if Midtrans throws (e.g. because it's not strictly pending or already expired), we can still mark it FAILED locally
    }

    await prisma.order.update({
      where: { id: orderId },
      data: { status: "FAILED" }
    });

    return { success: true };
  } catch (error: any) {
    console.error("Cancel Error:", error);
    return { success: false, message: error.message };
  }
}

function normalizeMidtransExpiry(dateStr: string | null | undefined): string | null {
  if (!dateStr) return null;
  try {
    let cleaned = dateStr.trim();
    // Handle "YYYY-MM-DD HH:mm:ss +0000" by stripping space before offset
    cleaned = cleaned.replace(/\s+([+-]\d{4})$/, "$1");
    // Replace space between date and time with T
    cleaned = cleaned.replace(" ", "T");
    const d = new Date(cleaned);
    if (!isNaN(d.getTime())) {
      return d.toISOString();
    }
    const raw = new Date(dateStr);
    if (!isNaN(raw.getTime())) {
      return raw.toISOString();
    }
  } catch (e) {}
  return null;
}

export async function verifyPayment(orderId: string) {
  try {
    let session: any = null;
    try {
      session = await auth();
    } catch {}

    const order = await prisma.order.findUnique({ where: { id: orderId } });
    if (!order) return { success: false };

    // Security: Only order owner or admin can verify order status
    if (
      session?.user?.id &&
      order.userId !== session.user.id &&
      !isAdminEmail(session?.user?.email)
    ) {
      return { success: false, error: "Unauthorized" };
    }

    // Fallback based on payment method: 15 mins for QRIS/E-Wallet, 24 hours for others
    const isShort = ['QRIS', 'GOPAY', 'SHOPEEPAY', 'OVO', 'DANA'].includes(order.paymentMethod || '');
    const expiryDurationMs = (isShort ? 15 : 24 * 60) * 60 * 1000;
    let expiryTime = new Date(order.createdAt.getTime() + expiryDurationMs).toISOString();
    // If already marked SUCCESS in DB, return immediately
    if (order.status === "SUCCESS") {
      return { success: true, status: "SUCCESS", justUpdated: false, expiryTime };
    }

    let transactionStatus = "pending";
    let fraudStatus = "";
    let gotCoreStatus = false;
    let statusResponseRaw: any = null;

    try {
      const statusResponse = await coreApi.transaction.status(orderId);
      gotCoreStatus = true;
      statusResponseRaw = statusResponse;
      transactionStatus = statusResponse.transaction_status;
      fraudStatus = statusResponse.fraud_status;
      if (statusResponse.expiry_time) {
        const norm = normalizeMidtransExpiry(statusResponse.expiry_time);
        if (norm) expiryTime = norm;
      }
    } catch (midtransErr) {
      console.log("Midtrans status API warning:", midtransErr);
      // Proceed with PENDING if midtrans throws (e.g. 404 because transaction hasn't fully registered)
    }

    console.log("verifyPayment called for:", orderId, "Status from Midtrans:", transactionStatus);
    let finalStatus = "PENDING";
    if (transactionStatus === "capture") {
      if (fraudStatus === "challenge") finalStatus = "PENDING";
      else if (fraudStatus === "accept") finalStatus = "SUCCESS";
    } else if (transactionStatus === "settlement") {
      finalStatus = "SUCCESS";
    } else if (transactionStatus === "cancel" || transactionStatus === "deny" || transactionStatus === "expire") {
      finalStatus = "FAILED";
    } else if (transactionStatus === "pending") {
      finalStatus = "PENDING";
    }

    const isSnapOrder = Boolean(order.paymentUrl && order.paymentUrl.includes("/snap/"));

    // Only hit Snap Token endpoint for actual Snap orders (skip wasted HTTP hop for Core API orders)
    if (finalStatus === "PENDING" && order.midtransId && (isSnapOrder || !gotCoreStatus)) {
      try {
        const snapBaseUrl = isProduction ? "https://app.midtrans.com" : "https://app.sandbox.midtrans.com";
        const snapRes = await fetch(`${snapBaseUrl}/snap/v1/transactions/${order.midtransId}`, {
          headers: { "Accept": "application/json" },
          cache: "no-store"
        });
        if (snapRes.status === 409) {
          const snapText = await snapRes.text();
          if (snapText.includes("succeed")) {
            finalStatus = "SUCCESS";
          }
        } else if (snapRes.status === 200) {
          const snapJson = await snapRes.json();
          if (snapJson.expiry_time) {
            const norm = normalizeMidtransExpiry(snapJson.expiry_time);
            if (norm) expiryTime = norm;
          }
        }
      } catch (snapErr) {
        console.log("Snap fallback check warning:", snapErr);
      }
    }

    if (order.status !== "SUCCESS" && finalStatus === "SUCCESS") {
      await prisma.$transaction(async (tx) => {
        // Atomic compare-and-swap: guarantees fulfillment executes exactly once
        const claimResult = await tx.order.updateMany({
          where: { id: orderId, status: { not: "SUCCESS" } },
          data: { status: "SUCCESS" }
        });

        if (claimResult.count === 0) {
          // Already fulfilled concurrently by Midtrans webhook
          return;
        }

        // Grant the Item!
        if (order.orderType === "EBOOK") {
          const productIdsToGrant = Array.from(new Set([
            ...(order.digitalProductId ? [order.digitalProductId] : []),
            ...(order.addonIds && Array.isArray(order.addonIds) ? (order.addonIds as string[]) : [])
          ])).filter(Boolean);

          if (productIdsToGrant.length > 0) {
            await tx.userOwnedProduct.createMany({
              data: productIdsToGrant.map((pid) => ({
                userId: order.userId,
                digitalProductId: pid
              })),
              skipDuplicates: true
            });
          }
        } else {
          // Dynamic PRO subscription & package fulfillment (4 independent pillars: Ebook, Tools, Automation, Riset)
          const setting = await tx.appSetting.findUnique({ where: { key: "PRICING_PACKAGES" } });
          const rawConfig = setting?.value ? JSON.parse(setting.value as string) : null;

          const currentUser = await tx.user.findUnique({
            where: { id: order.userId },
            select: {
              role: true,
              hasProBook: true,
              proToolsExpiredAt: true,
              proAutomationExpiredAt: true,
              proRisetExpiredAt: true,
              automationAgentLimit: true,
            },
          });

          // Cek agen automasi existing milik user
          const existingAccounts = await tx.instagramAccount.findMany({
            where: { userId: order.userId },
            orderBy: { createdAt: "asc" },
          });

          const now = new Date();
          const currentLimit = currentUser?.automationAgentLimit || 1;
          const hasExpiredAgent = existingAccounts.some(
            (acc: any) => !acc.expiredAt || new Date(acc.expiredAt) <= now
          );
          // Jika seluruh agen masih aktif dan jumlah agen sudah mencapai limit -> Pembelian ini menambah slot agen baru!
          const isAddingAgentSlot = existingAccounts.length >= currentLimit && !hasExpiredAgent;

          const { meta, updateData } = calculateSubscriptionFulfillment({
            orderType: order.orderType,
            currentUser,
            rawPricingConfig: rawConfig,
            isAddingAgentSlot,
          });

          await tx.user.update({
            where: { id: order.userId },
            data: updateData,
          });

          // Update per-agent expiry jika paket adalah automation / plus ATAU memiliki bonus bundledRooms.automationDays
          const autoDays =
            meta.category === "automation" || meta.category === "plus"
              ? meta.durationDays > 0
                ? meta.durationDays
                : 30
              : meta.bundledRooms?.automationDays || 0;

          if (autoDays > 0) {
            if (hasExpiredAgent) {
              // Perpanjang agen yang sedang expired
              const expiredTarget = existingAccounts.find(
                (acc: any) => !acc.expiredAt || new Date(acc.expiredAt) <= now
              );
              if (expiredTarget) {
                const cur = expiredTarget.expiredAt && new Date(expiredTarget.expiredAt) > now
                  ? new Date(expiredTarget.expiredAt)
                  : now;
                const newAgentExpiry = new Date(cur.getTime() + autoDays * 86400000);
                await tx.instagramAccount.update({
                  where: { id: expiredTarget.id },
                  data: { expiredAt: newAgentExpiry, isActive: true },
                });
              }
            } else if (!isAddingAgentSlot && existingAccounts.length > 0) {
              // Perpanjang agen aktif pertama jika bukan penambahan slot
              const target = existingAccounts[0];
              const cur = target.expiredAt && new Date(target.expiredAt) > now ? new Date(target.expiredAt) : now;
              const newAgentExpiry = new Date(cur.getTime() + autoDays * 86400000);
              await tx.instagramAccount.update({
                where: { id: target.id },
                data: { expiredAt: newAgentExpiry, isActive: true },
              });
            }
          }

          // Unlock bundled E-books from PRICING_PACKAGES config + any add-on E-books purchased with the package
          const allGrantIds = Array.from(
            new Set([
              ...(meta.bundledProductIds || []),
              ...(order.addonIds && Array.isArray(order.addonIds) ? (order.addonIds as string[]) : []),
            ])
          ).filter(Boolean);

          if (allGrantIds.length > 0) {
            await tx.userOwnedProduct.createMany({
              data: allGrantIds.map((pid) => ({
                userId: order.userId,
                digitalProductId: pid,
              })),
              skipDuplicates: true,
            });
          }
        }
      });
      try {
        revalidatePath("/");
        revalidatePath("/ruang-belajar");
        revalidatePath("/ruang-ngonten");
        revalidatePath("/ruang-riset");
        revalidatePath("/ruang-automation");
        revalidatePath("/pengaturan");
        revalidatePath("/dashboard");
      } catch (e) {}
      try {
        revalidateTag("admin-dashboard-stats", "default");
        revalidateTag("global-stats", "default");
        revalidateTag("ebook-catalog", "default");
        revalidateTag("user-ownership", "default");
        revalidateTag("user-orders", "default");
        revalidateTag("user-session", "default");
      } catch (e) {}
      return { success: true, status: finalStatus, justUpdated: true, expiryTime };
    }
    
    // Update to failed if midtrans says it failed but our DB is still pending
    if (order.status === "PENDING" && finalStatus === "FAILED") {
       await prisma.order.update({ where: { id: orderId }, data: { status: "FAILED" } });
    }

    // Reconstruct Core API QRIS/GoPay payload if still PENDING (supports cross-device resume!)
    let corePayment: CorePaymentPayload | null = null;
    if (
      finalStatus === "PENDING" &&
      !isSnapOrder &&
      (order.paymentMethod === "QRIS" || order.paymentMethod === "GOPAY")
    ) {
      const txId = statusResponseRaw?.transaction_id || order.midtransId || null;
      const qrString: string | null = statusResponseRaw?.qr_string || null;
      const extracted = extractCoreActions(statusResponseRaw?.actions);
      const coreApiBase = isProduction ? "https://api.midtrans.com" : "https://api.sandbox.midtrans.com";
      const deterministicQrUrl = txId
        ? order.paymentMethod === "QRIS"
          ? `${coreApiBase}/v2/qris/${txId}/qr-code`
          : `${coreApiBase}/v2/gopay/${txId}/qr-code`
        : null;
      const qrDataUrl = await generateQrDataUrl(qrString);

      corePayment = {
        orderId: order.id,
        paymentMethodKey: order.paymentMethod as PaymentMethodKey,
        grossAmount: order.amount,
        expiryTime,
        transactionId: txId,
        qrString,
        qrDataUrl,
        qrImageUrl: extracted.qrImageUrl || deterministicQrUrl,
        qrFallbackImageUrl: extracted.qrFallbackImageUrl || (extracted.qrImageUrl && deterministicQrUrl && extracted.qrImageUrl !== deterministicQrUrl ? deterministicQrUrl : null),
        deeplinkUrl: extracted.deeplinkUrl,
      };
    }

    return { success: true, status: finalStatus, justUpdated: false, expiryTime, corePayment };
  } catch (error) {
    console.error("Verification Error:", error);
    return { success: false };
  }
}