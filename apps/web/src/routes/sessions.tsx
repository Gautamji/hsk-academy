import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useSession } from "@hsk/auth/client";
import { openRazorpayCheckout } from "../lib/razorpay-checkout";

export const Route = createFileRoute("/sessions")({
  component: LiveSessionsPage,
});

interface LiveSessionItem {
  id: string;
  title: string;
  sessionType: "webinar" | "group_tuition" | "one_on_one";
  description: string | null;
  scheduledAt: string;
  durationMin: number;
  priceInPaise: number;
  maxSeats: number;
  prerecordedUrl?: string | null;
  includesSoftware?: boolean;
  teacherName: string;
}

function LiveSessionsPage() {
  const { data: session } = useSession();
  const [items, setItems] = useState<LiveSessionItem[]>([]);
  const [filter, setFilter] = useState<"all" | "webinar" | "group_tuition" | "one_on_one">("all");
  const [bookedIds, setBookedIds] = useState<Record<string, boolean>>({});
  const [couponInput, setCouponInput] = useState("");
  const [appliedDiscount, setAppliedDiscount] = useState<{ code: string; percent: number } | null>(null);
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/trpc/sessions.listPublic")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { data?: LiveSessionItem[] } } | null) => {
        if (json?.result?.data) setItems(json.result.data);
      })
      .catch(() => {});
  }, []);

  const typeLabel: Record<LiveSessionItem["sessionType"], { name: string; badge: string }> = {
    webinar: { name: "Live Webinar", badge: "bg-sky-50 text-sky-700" },
    group_tuition: { name: "Group Tuition", badge: "bg-amber-50 text-amber-800" },
    one_on_one: { name: "1-on-1 Coaching", badge: "bg-purple-50 text-purple-800" },
  };

  async function handleBook(s: LiveSessionItem) {
    if (!session?.user) return;
    setStatusMsg(null);
    const res = await fetch("/api/trpc/sessions.createBookingOrder", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ sessionId: s.id, couponCode: appliedDiscount?.code }),
    });
    const json = (await res.json()) as {
      result?: {
        data?: {
          free: boolean;
          orderId?: string;
          amountInPaise?: number;
          keyId?: string;
          title?: string;
        };
      };
      error?: { message?: string };
    };

    if (!res.ok || !json?.result?.data) {
      setStatusMsg(json?.error?.message ?? "Could not start booking.");
      return;
    }

    const data = json.result.data;
    if (data.free) {
      setBookedIds((p) => ({ ...p, [s.id]: true }));
      return;
    }

    await openRazorpayCheckout({
      key: data.keyId!,
      name: "HSK Academy",
      description: data.title ?? s.title,
      orderId: data.orderId,
      amountInPaise: data.amountInPaise,
      prefillName: session.user.name,
      prefillEmail: session.user.email,
      onSuccess: async (payload) => {
        const verifyRes = await fetch("/api/trpc/sessions.verifyBookingPayment", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            sessionId: s.id,
            razorpayOrderId: payload.razorpay_order_id ?? data.orderId!,
            razorpayPaymentId: payload.razorpay_payment_id,
            razorpaySignature: payload.razorpay_signature,
            amountInPaise: data.amountInPaise ?? s.priceInPaise,
          }),
        });
        if (verifyRes.ok) {
          setBookedIds((p) => ({ ...p, [s.id]: true }));
        } else {
          setStatusMsg("Payment verification failed.");
        }
      },
      onError: (msg) => setStatusMsg(msg),
    });
  }

  const visible = items.filter((i) => filter === "all" || i.sessionType === filter);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Live Webinars, Group Tuitions &amp; 1-on-1 Coaching</h1>
          <p className="mt-1 text-sm text-slate-600">
            Learn live with an instructor—join interactive webinars, small-group practice, or book private 1-on-1 time.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(["all", "webinar", "group_tuition", "one_on_one"] as const).map((f) => (
            <button
              key={f}
              type="button"
              onClick={() => setFilter(f)}
              className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${
                filter === f ? "bg-red-600 text-white" : "border border-slate-200 bg-white text-slate-700"
              }`}
            >
              {f === "all" ? "All" : typeLabel[f].name}
            </button>
          ))}
        </div>
      </div>

      {statusMsg && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-800">{statusMsg}</div>
      )}

      {/* Promo Coupon Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-slate-200 bg-white p-3">
        <input
          type="text"
          value={couponInput}
          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
          placeholder="Have a promo code? (e.g. REEL20)"
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase"
        />
        <button
          type="button"
          onClick={async () => {
            if (!couponInput.trim()) return;
            const inputJson = encodeURIComponent(JSON.stringify({ code: couponInput.trim() }));
            const res = await fetch(`/api/trpc/coupons.validate?input=${inputJson}`);
            const json = (await res.json()) as {
              result?: { data?: { code: string; discountPercent: number } | null };
            };
            if (json?.result?.data) {
              setAppliedDiscount({
                code: json.result.data.code,
                percent: json.result.data.discountPercent,
              });
              setStatusMsg(null);
            } else {
              setAppliedDiscount(null);
              setStatusMsg("Coupon code not found or inactive.");
            }
          }}
          className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
        >
          Apply Code
        </button>
        {appliedDiscount && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            ✓ {appliedDiscount.code} ({appliedDiscount.percent}% off applied)
          </span>
        )}
      </div>

      {visible.length === 0 ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center">
          <p className="text-sm text-slate-600">
            No upcoming live sessions are posted yet. Teachers can schedule webinars, group tuitions, and 1-on-1 slots
            from their Teacher Dashboard.
          </p>
          <Link
            to="/learn"
            className="mt-4 inline-block rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700"
          >
            Continue Self-Paced Lessons →
          </Link>
        </div>
      ) : (
        <div className="grid gap-5 md:grid-cols-2 lg:grid-cols-3">
          {visible.map((s) => {
            const meta = typeLabel[s.sessionType];
            const priceLabel = s.priceInPaise === 0 ? "Free" : `₹${(s.priceInPaise / 100).toFixed(0)}`;
            const isBooked = bookedIds[s.id];
            return (
              <div key={s.id} className="flex flex-col justify-between rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
                <div>
                  <div className="flex items-center justify-between">
                    <span className={`rounded-full px-2.5 py-0.5 text-xs font-bold ${meta.badge}`}>{meta.name}</span>
                    <span className="text-sm font-extrabold text-red-600">{priceLabel}</span>
                  </div>
                  <h2 className="mt-3 text-lg font-bold text-slate-900">{s.title}</h2>
                  <p className="mt-1 text-xs text-slate-500">
                    Hosted by <strong>{s.teacherName}</strong> ·{" "}
                    {new Date(s.scheduledAt).toLocaleString([], { dateStyle: "medium", timeStyle: "short" })} ·{" "}
                    {s.durationMin} min
                  </p>
                  {s.includesSoftware && s.priceInPaise > 0 && (
                    <span className="mt-2 inline-block rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-700">
                      ✓ Includes Full Software Access Free
                    </span>
                  )}
                  {s.prerecordedUrl && (
                    <span className="mt-2 ml-1 inline-block rounded-full bg-slate-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                      ▶ Prerecorded Lesson Included
                    </span>
                  )}
                  {s.description && <p className="mt-3 text-sm text-slate-600">{s.description}</p>}
                </div>

                <div className="mt-5">
                  {!session?.user ? (
                    <Link
                      to="/signin"
                      className="block w-full rounded-xl bg-slate-900 py-2.5 text-center text-xs font-bold text-white hover:bg-slate-800"
                    >
                      Sign In to Book
                    </Link>
                  ) : isBooked ? (
                    <div className="rounded-xl bg-emerald-50 py-2.5 text-center text-xs font-bold text-emerald-700">
                      Booked ✓
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => handleBook(s)}
                      className="w-full rounded-xl bg-red-600 py-2.5 text-xs font-bold text-white hover:bg-red-700"
                    >
                      {s.priceInPaise === 0 ? "Reserve Free Seat" : `Book & Pay (${priceLabel})`}
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
