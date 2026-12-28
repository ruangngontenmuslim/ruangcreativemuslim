import { NextRequest, NextResponse } from "next/server";
import { invalidatePaymentCaches } from "@/lib/server/paymentRevalidation";
import { coreApi } from "@/lib/midtrans";
import prisma from "@/lib/prisma";
import { fulfillOrderSubscriptionInTx } from "@/lib/server/fulfillOrderSubscription";
import crypto from "crypto";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    
    // Validate signature & status using midtrans-client or direct SHA-512 fallback
    let statusResponse: any;
    try {
      statusResponse = await coreApi.transaction.notification(body);
    } catch (coreApiErr) {
      console.warn("coreApi.transaction.notification threw, checking signature directly:", coreApiErr);
      const serverKey = process.env.MIDTRANS_SERVER_KEY || "";
      const rawSignature = `${body.order_id}${body.status_code}${body.gross_amount}${serverKey}`;
      const hash = crypto.createHash("sha512").update(rawSignature).digest("hex");
      if (body.signature_key && body.signature_key === hash) {
        statusResponse = body;
      } else {
        throw coreApiErr;
      }
    }
    
    const orderId = statusResponse.order_id;
    const transactionStatus = statusResponse.transaction_status;
    const fraudStatus = statusResponse.fraud_status;

    let finalStatus = "PENDING";

    if (transactionStatus === "capture") {
      if (fraudStatus === "challenge") {
        finalStatus = "PENDING";
      } else if (fraudStatus === "accept") {
        finalStatus = "SUCCESS";
      }
    } else if (transactionStatus === "settlement") {
      finalStatus = "SUCCESS";
    } else if (transactionStatus === "cancel" || transactionStatus === "deny" || transactionStatus === "expire") {
      finalStatus = "FAILED";
    } else if (transactionStatus === "pending") {
      finalStatus = "PENDING";
    }

    // Find Order
    const order = await prisma.order.findUnique({
      where: { id: orderId }
    });

    if (!order) {
      return NextResponse.json({ error: "Order not found" }, { status: 404 });
    }

    if (statusResponse.gross_amount && Math.round(Number(statusResponse.gross_amount)) !== order.amount) {
      console.warn(`Gross amount mismatch for order ${orderId}: expected ${order.amount}, got ${statusResponse.gross_amount}`);
      return NextResponse.json({ error: "Gross amount mismatch" }, { status: 400 });
    }

    // Only process if it was pending and became success
    const didTransitionToSuccess = order.status !== "SUCCESS" && finalStatus === "SUCCESS";
    let didUpdateNonSuccess = false;
    if (didTransitionToSuccess) {
      await prisma.$transaction(async (tx) => {
        // Atomic compare-and-swap: guarantees fulfillment executes exactly once
        const claimResult = await tx.order.updateMany({
          where: { id: orderId, status: { not: "SUCCESS" } },
          data: { status: "SUCCESS" }
        });

        if (claimResult.count === 0) {
          // Already fulfilled concurrently by verifyPayment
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
              proThreadsExpiredAt: true,
              proRisetExpiredAt: true,
              automationAgentLimit: true,
              threadsAgentLimit: true,
            },
          });

          await fulfillOrderSubscriptionInTx(tx, {
            order,
            currentUser,
            rawPricingConfig: rawConfig,
          });
        }
      });
    } else if (order.status !== "SUCCESS") {
      // Just update status if failed/pending and order was not already completed
      if (order.status !== finalStatus) {
        await prisma.order.update({
          where: { id: orderId },
          data: { status: finalStatus }
        });
        didUpdateNonSuccess = true;
      }
    }

    if (didTransitionToSuccess || didUpdateNonSuccess) {
      invalidatePaymentCaches({
        source: "route",
        status: finalStatus,
        orderType: order.orderType,
      });
    }

    return NextResponse.json({ success: true, status: finalStatus });
  } catch (error: any) {
    console.error("Webhook Error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
