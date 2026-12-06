import { createFileRoute } from "@tanstack/react-router";
import { createDb, eq, payments, subscriptions } from "@hsk/db";
import { verifyRazorpaySignature } from "@hsk/api";
import { getWorkerEnv } from "../lib/worker-env";

export const Route = createFileRoute("/api/webhooks/razorpay")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const wEnv = getWorkerEnv();
        const signature = request.headers.get("x-razorpay-signature");
        const rawBody = await request.text();

        if (!signature || !rawBody || !wEnv.RAZORPAY_WEBHOOK_SECRET) {
          return Response.json({ error: "Missing signature, payload, or webhook secret" }, { status: 400 });
        }

        const isValid = await verifyRazorpaySignature(rawBody, signature, wEnv.RAZORPAY_WEBHOOK_SECRET);
        if (!isValid) {
          return Response.json({ error: "Invalid webhook signature" }, { status: 401 });
        }

        const event = JSON.parse(rawBody) as {
          event: string;
          payload?: {
            subscription?: { entity?: { id: string; status: string; current_end?: number } };
            payment?: {
              entity?: {
                id: string;
                order_id?: string;
                subscription_id?: string;
                amount: number;
                currency: string;
                status: string;
                notes?: { userId?: string };
              };
            };
          };
        };

        const db = createDb(wEnv.DB);
        const subEntity = event.payload?.subscription?.entity;
        if (subEntity?.id) {
          const mappedStatus =
            subEntity.status === "active" ||
            subEntity.status === "authenticated" ||
            subEntity.status === "pending" ||
            subEntity.status === "halted" ||
            subEntity.status === "cancelled" ||
            subEntity.status === "completed"
              ? subEntity.status
              : "created";

          await db
            .update(subscriptions)
            .set({
              status: mappedStatus,
              currentPeriodEnd: subEntity.current_end ? new Date(subEntity.current_end * 1000) : null,
              updatedAt: new Date(),
            })
            .where(eq(subscriptions.razorpaySubscriptionId, subEntity.id));
        }

        const payEntity = event.payload?.payment?.entity;
        if (payEntity?.id && payEntity.notes?.userId) {
          const payStatus =
            payEntity.status === "captured" || payEntity.status === "failed" || payEntity.status === "refunded"
              ? payEntity.status
              : "authorized";

          await db
            .insert(payments)
            .values({
              id: crypto.randomUUID(),
              userId: payEntity.notes.userId,
              razorpayPaymentId: payEntity.id,
              razorpayOrderId: payEntity.order_id ?? null,
              razorpaySubscriptionId: payEntity.subscription_id ?? null,
              amountInPaise: payEntity.amount,
              currency: payEntity.currency ?? "INR",
              status: payStatus,
              createdAt: new Date(),
            })
            .onConflictDoNothing();
        }

        return Response.json({ received: true, event: event.event });
      },
    },
  },
});
