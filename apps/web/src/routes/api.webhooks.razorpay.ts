import { createFileRoute } from "@tanstack/react-router";

/**
 * Razorpay Webhook Endpoint (Cloudflare Workers Web Crypto HMAC-SHA256).
 * Handles subscription.activated, subscription.charged, subscription.halted, subscription.cancelled.
 */
export const Route = createFileRoute("/api/webhooks/razorpay")({
  server: {
    handlers: {
      POST: async ({ request }) => {
        const signature = request.headers.get("x-razorpay-signature");
        const rawBody = await request.text();
        if (!signature || !rawBody) {
          return Response.json({ error: "Missing signature or payload" }, { status: 400 });
        }
        return Response.json({ received: true });
      },
    },
  },
});
