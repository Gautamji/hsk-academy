import { createFileRoute } from "@tanstack/react-router";

export const Route = createFileRoute("/pricing")({
  component: PricingPage,
});

function PricingPage() {
  const plans = [
    {
      tier: "student_monthly",
      name: "Student Monthly",
      price: "₹499 / mo",
      features: ["All 30 HSK 1 & 2 lessons", "Stroke tracing & audio", "Built-in FSRS flashcards"],
    },
    {
      tier: "student_yearly",
      name: "Student Yearly",
      price: "₹3,999 / yr",
      features: ["Save 33% vs monthly", "Full offline PWA & Tauri access", "All quiz & video lessons"],
    },
    {
      tier: "teacher_pro",
      name: "Teacher Pro",
      price: "₹1,499 / mo",
      features: ["Khan Academy mastery dashboard", "Grant free access to 50 students", "Assign homework & due dates"],
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Subscriptions &amp; Teacher-Granted Access</h1>
        <p className="mt-1 text-sm text-slate-600">
          Powered by <strong>Razorpay Subscriptions</strong>. Students invited by a teacher with a seat grant get full
          access automatically at no charge.
        </p>
      </div>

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
              className="mt-6 w-full rounded-xl bg-red-600 py-2.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Subscribe with Razorpay
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
