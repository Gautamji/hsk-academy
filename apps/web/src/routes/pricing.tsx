import { useState } from "react";
import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useSession } from "@hsk/auth/client";
import { openRazorpayCheckout } from "../lib/razorpay-checkout";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
});

function PricingPage() {
  const { data: session } = useSession();
  const navigate = useNavigate();
  const [statusMsg, setStatusMsg] = useState<string | null>(null);
  const [loadingTier, setLoadingTier] = useState<string | null>(null);

  const plans = [
    {
      tier: "student_monthly" as const,
      name: "Student Monthly",
      price: "₹499 / mo",
      features: ["All 30 HSK 1 & 2 lessons", "Stroke tracing & audio", "Built-in smart flashcards"],
    },
    {
      tier: "student_yearly" as const,
      name: "Student Yearly",
      price: "₹3,999 / yr",
      features: ["Save 33% vs monthly", "Offline study on web & desktop", "All quiz & video lessons"],
    },
    {
      tier: "teacher_pro" as const,
      name: "Teacher Pro",
      price: "₹1,499 / mo",
      features: ["Student mastery & progress dashboard", "Grant free access to 50 students", "Assign homework & due dates"],
    },
  ];

  async function handleSubscribe(tier: "student_monthly" | "student_yearly" | "teacher_pro", name: string) {
    if (!session?.user) {
      navigate({ to: "/signin" });
      return;
    }

    setStatusMsg(null);
    setLoadingTier(tier);
    try {
      const res = await fetch("/api/trpc/billing.createSubscription", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ planTier: tier }),
      });
      const json = (await res.json()) as {
        result?: { data?: { subscriptionId: string; keyId: string } };
        error?: { message?: string };
      };

      if (!res.ok || !json?.result?.data) {
        setStatusMsg(json?.error?.message ?? "Could not start subscription. Check Razorpay plan configuration.");
        return;
      }

      const { subscriptionId, keyId } = json.result.data;
      await openRazorpayCheckout({
        key: keyId,
        name: "HSK Academy",
        description: `${name} Subscription`,
        subscriptionId,
        prefillName: session.user.name,
        prefillEmail: session.user.email,
        onSuccess: async (payload) => {
          const verifyRes = await fetch("/api/trpc/billing.verifyCheckoutSignature", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              razorpayPaymentId: payload.razorpay_payment_id,
              razorpaySubscriptionId: payload.razorpay_subscription_id ?? subscriptionId,
              razorpaySignature: payload.razorpay_signature,
            }),
          });
          setStatusMsg(verifyRes.ok ? `Subscription active for ${name}!` : "Payment verification failed.");
        },
        onError: (msg) => setStatusMsg(msg),
      });
    } catch {
      setStatusMsg("Network error starting Razorpay checkout.");
    } finally {
      setLoadingTier(null);
    }
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Choose Your Learning Plan</h1>
        <p className="mt-1 text-sm text-slate-600">
          Start learning for free, or upgrade for full access. Students invited by a teacher receive full access
          automatically at no extra cost.
        </p>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm font-medium text-amber-900">
          {statusMsg}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-3">
        {plans.map((p) => (
          <div key={p.tier} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
            <div>
              <h2 className="text-lg font-bold text-slate-900">{p.name}</h2>
              <div className="mt-2 text-2xl font-extrabold text-red-600">{p.price}</div>
              <ul className="mt-4 space-y-2 text-sm text-slate-600">
                {p.features.map((f) => (
                  <li key={f}>✓ {f}</li>
                ))}
              </ul>
            </div>
            <button
              type="button"
              disabled={loadingTier === p.tier}
              onClick={() => handleSubscribe(p.tier, p.name)}
              className="mt-6 w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700 disabled:opacity-50"
            >
              {loadingTier === p.tier ? "Opening Razorpay..." : "Subscribe with Razorpay"}
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
