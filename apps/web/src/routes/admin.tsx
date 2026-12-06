import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useSession } from "@hsk/auth/client";

export const Route = createFileRoute("/admin")({
  component: AdminDashboardPage,
});

interface UsageStats {
  totalUsers: number;
  students: number;
  teachers: number;
  totalClasses: number;
  activeSubscriptions: number;
  activeGrants: number;
  lessonsCompleted: number;
  flashcardReviews: number;
  capturedPayments: number;
}

interface AdminUserRow {
  id: string;
  name: string;
  email: string;
  role: "student" | "teacher" | "admin" | "super_admin";
  xp: number;
  streakDays: number;
}

interface RevenueStats {
  grossRevenueInr: number;
  paidSubscribers: number;
  paidSessionBookings: number;
  teacherGrantedSeats: number;
}

function AdminDashboardPage() {
  const { data: session, isPending } = useSession();
  const userRole = String((session?.user as Record<string, unknown> | undefined)?.role ?? "student");

  const [stats, setStats] = useState<UsageStats | null>(null);
  const [revenue, setRevenue] = useState<RevenueStats | null>(null);
  const [feeModel, setFeeModel] = useState<"percent" | "per_student">("percent");
  const [feeRate, setFeeRate] = useState<number>(10); // 10% default or ₹50/student
  const [users, setUsers] = useState<AdminUserRow[]>([]);
  const [generatedCode, setGeneratedCode] = useState<string | null>(null);

  useEffect(() => {
    if (userRole !== "admin" && userRole !== "super_admin") return;

    fetch("/api/trpc/admin.usageStats")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { data?: UsageStats } } | null) => {
        if (json?.result?.data) setStats(json.result.data);
      })
      .catch(() => {});

    if (userRole === "super_admin") {
      fetch("/api/trpc/admin.listUsers")
        .then((r) => (r.ok ? r.json() : null))
        .then((json: { result?: { data?: AdminUserRow[] } } | null) => {
          if (json?.result?.data) setUsers(json.result.data);
        })
        .catch(() => {});

      fetch("/api/trpc/admin.revenueStats")
        .then((r) => (r.ok ? r.json() : null))
        .then((json: { result?: { data?: RevenueStats } } | null) => {
          if (json?.result?.data) setRevenue(json.result.data);
        })
        .catch(() => {});
    }
  }, [userRole]);

  if (isPending) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading admin console...</div>;
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Admin Sign In Required</h1>
        <p className="mt-2 text-sm text-slate-600">Sign in with an Admin or Super Admin account to view usage stats.</p>
        <Link to="/signin" className="mt-5 inline-block rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white">
          Sign In
        </Link>
      </div>
    );
  }

  if (userRole !== "admin" && userRole !== "super_admin") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h1 className="text-xl font-bold text-rose-900">Restricted Area</h1>
        <p className="mt-2 text-sm text-rose-700">This console is restricted to Admin and Super Admin accounts.</p>
      </div>
    );
  }

  const statCards = [
    { label: "Total Users", value: stats?.totalUsers ?? 0 },
    { label: "Students", value: stats?.students ?? 0 },
    { label: "Teachers", value: stats?.teachers ?? 0 },
    { label: "Active Classes", value: stats?.totalClasses ?? 0 },
    { label: "Paid Subscriptions", value: stats?.activeSubscriptions ?? 0 },
    { label: "Teacher-Granted Seats", value: stats?.activeGrants ?? 0 },
    { label: "Lesson Completions", value: stats?.lessonsCompleted ?? 0 },
    { label: "Flashcard Reviews", value: stats?.flashcardReviews ?? 0 },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">
            {userRole === "super_admin" ? "Super Admin" : "Admin"} Console &amp; Usage Stats
          </h1>
          <p className="text-sm text-slate-600">
            Monitor platform adoption, generate teacher onboarding invites, and manage account roles.
          </p>
        </div>
        <span className="rounded-full bg-slate-900 px-3.5 py-1 text-xs font-bold uppercase text-white">
          {userRole.replace("_", " ")}
        </span>
      </div>

      {/* Live Usage Stats */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {statCards.map((c) => (
          <div key={c.label} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
            <div className="text-xs font-medium text-slate-500">{c.label}</div>
            <div className="mt-1 text-2xl font-extrabold text-slate-900">{c.value}</div>
          </div>
        ))}
      </section>

      {/* Teacher Invite Generator */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Onboard a New Teacher</h2>
        <p className="mt-1 text-xs text-slate-500">
          Generate a single-use invite code so a new teacher can activate their classroom dashboard.
        </p>
        <div className="mt-3 flex items-center gap-3">
          <button
            type="button"
            onClick={async () => {
              const res = await fetch("/api/trpc/teacherOnboarding.createInvite", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ maxStudentSeats: 50 }),
              });
              if (res.ok) {
                const json = (await res.json()) as { result?: { data?: { code: string } } };
                if (json?.result?.data?.code) setGeneratedCode(json.result.data.code);
              }
            }}
            className="rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white hover:bg-red-700"
          >
            Generate Teacher Invite Code
          </button>
          {generatedCode && (
            <span className="rounded-lg bg-emerald-50 px-3 py-1.5 font-mono text-sm font-bold text-emerald-800">
              {generatedCode}
            </span>
          )}
        </div>
      </section>

      {/* Super Admin Revenue & Platform Fee Calculator */}
      {userRole === "super_admin" && (
        <section className="rounded-xl border border-emerald-200 bg-emerald-50/40 p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">Owner Revenue &amp; Platform Fee Tracker</h2>
              <p className="text-xs text-slate-600">
                Track paid users, gross Razorpay revenue, and your monthly platform share.
              </p>
            </div>
            <div className="flex items-center gap-2 text-xs">
              <select
                value={feeModel}
                onChange={(e) => {
                  const next = e.target.value as "percent" | "per_student";
                  setFeeModel(next);
                  setFeeRate(next === "percent" ? 10 : 50);
                }}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
              >
                <option value="percent">% Revenue Share</option>
                <option value="per_student">Per Paid Student (₹/mo)</option>
              </select>
              <input
                type="number"
                min={0}
                value={feeRate}
                onChange={(e) => setFeeRate(Number(e.target.value) || 0)}
                className="w-20 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-semibold"
              />
              <span className="font-semibold text-slate-600">{feeModel === "percent" ? "%" : "₹/student"}</span>
            </div>
          </div>

          <div className="mt-4 grid gap-4 sm:grid-cols-4">
            <div className="rounded-xl bg-white p-4 border border-slate-200">
              <div className="text-xs text-slate-500">Paid Subscribers</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">{revenue?.paidSubscribers ?? 0}</div>
            </div>
            <div className="rounded-xl bg-white p-4 border border-slate-200">
              <div className="text-xs text-slate-500">Paid Session Bookings</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">{revenue?.paidSessionBookings ?? 0}</div>
            </div>
            <div className="rounded-xl bg-white p-4 border border-slate-200">
              <div className="text-xs text-slate-500">Gross Revenue</div>
              <div className="mt-1 text-2xl font-extrabold text-slate-900">
                ₹{(revenue?.grossRevenueInr ?? 0).toLocaleString("en-IN")}
              </div>
            </div>
            <div className="rounded-xl bg-emerald-600 p-4 text-white">
              <div className="text-xs text-emerald-100">Your Platform Share</div>
              <div className="mt-1 text-2xl font-extrabold">
                ₹
                {(feeModel === "percent"
                  ? Math.round(((revenue?.grossRevenueInr ?? 0) * feeRate) / 100)
                  : (revenue?.paidSubscribers ?? 0) * feeRate
                ).toLocaleString("en-IN")}
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Super Admin Role Management */}
      {userRole === "super_admin" && (
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">User &amp; Role Management (Super Admin)</h2>
          <div className="mt-4 overflow-x-auto">
            <table className="w-full border-collapse text-left text-sm">
              <thead>
                <tr className="border-b border-slate-200 text-xs text-slate-500">
                  <th className="py-2 pr-4">Name</th>
                  <th className="py-2 pr-4">Email</th>
                  <th className="py-2 pr-4">XP</th>
                  <th className="py-2">Role</th>
                </tr>
              </thead>
              <tbody>
                {users.map((u) => (
                  <tr key={u.id} className="border-b border-slate-100">
                    <td className="py-2.5 pr-4 font-medium text-slate-900">{u.name}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{u.email}</td>
                    <td className="py-2.5 pr-4 text-slate-600">{u.xp}</td>
                    <td className="py-2.5">
                      <select
                        value={u.role}
                        onChange={async (e) => {
                          const nextRole = e.target.value as AdminUserRow["role"];
                          await fetch("/api/trpc/admin.setUserRole", {
                            method: "POST",
                            headers: { "Content-Type": "application/json" },
                            body: JSON.stringify({ userId: u.id, role: nextRole }),
                          });
                          setUsers((prev) => prev.map((row) => (row.id === u.id ? { ...row, role: nextRole } : row)));
                        }}
                        className="rounded-lg border border-slate-300 px-2.5 py-1 text-xs font-semibold"
                      >
                        <option value="student">student</option>
                        <option value="teacher">teacher</option>
                        <option value="admin">admin</option>
                        <option value="super_admin">super_admin</option>
                      </select>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
