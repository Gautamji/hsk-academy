import { useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { HSK1_LESSONS } from "@hsk/curriculum";

export const Route = createFileRoute("/teacher")({
  component: TeacherDashboardPage,
});

function TeacherDashboardPage() {
  const [inviteCode, setInviteCode] = useState("");
  const [grantEmail, setGrantEmail] = useState("");
  const [grantScope, setGrantScope] = useState<"ALL" | "HSK1" | "HSK2">("ALL");
  const [grants, setGrants] = useState([
    { email: "alice@example.com", scope: "ALL", status: "active" },
    { email: "marco@example.com", scope: "HSK1", status: "active" },
  ]);

  const sampleStudents = [
    { name: "Alice Chen", mastery: ["mastered", "mastered", "practicing", "not_started", "needs_help"] },
    { name: "Marco Rossi", mastery: ["mastered", "practicing", "practicing", "not_started", "not_started"] },
    { name: "Priya Sharma", mastery: ["mastered", "mastered", "mastered", "practicing", "not_started"] },
  ] as const;

  const badgeStyle: Record<string, string> = {
    mastered: "bg-emerald-500 text-white",
    practicing: "bg-amber-400 text-slate-900",
    needs_help: "bg-rose-500 text-white",
    not_started: "bg-slate-200 text-slate-500",
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Teacher Dashboard (Khan Academy Style)</h1>
          <p className="text-sm text-slate-600">
            Multi-teacher classrooms, homework assignments, student mastery matrix, and direct student access grants.
          </p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm">
          Class Code: <span className="font-mono font-bold text-red-700">H1-9K2M</span>
        </div>
      </div>

      {/* Multi-Teacher Onboarding + Grant Student Access */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Multi-Teacher Onboarding</h2>
          <p className="mt-1 text-xs text-slate-500">
            New teachers enter an admin-issued invite code (`TCH-XXXXXX`) to unlock teacher role &amp; student seats.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="text"
              value={inviteCode}
              onChange={(e) => setInviteCode(e.target.value)}
              placeholder="Enter teacher invite code..."
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              className="rounded-lg bg-slate-900 px-4 py-1.5 text-sm font-semibold text-white hover:bg-slate-800"
            >
              Claim Seat
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Grant Free Access to Student</h2>
          <p className="mt-1 text-xs text-slate-500">
            Teachers can grant full HSK 1/2 access to any student by email without requiring a Razorpay subscription.
          </p>
          <div className="mt-3 flex flex-wrap gap-2">
            <input
              type="email"
              value={grantEmail}
              onChange={(e) => setGrantEmail(e.target.value)}
              placeholder="student@email.com"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <select
              value={grantScope}
              onChange={(e) => setGrantScope(e.target.value as "ALL" | "HSK1" | "HSK2")}
              className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
            >
              <option value="ALL">HSK 1 + 2</option>
              <option value="HSK1">HSK 1 Only</option>
              <option value="HSK2">HSK 2 Only</option>
            </select>
            <button
              type="button"
              onClick={() => {
                if (!grantEmail.trim()) return;
                setGrants((prev) => [{ email: grantEmail.trim(), scope: grantScope, status: "active" }, ...prev]);
                setGrantEmail("");
              }}
              className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Grant Access
            </button>
          </div>
          <ul className="mt-3 space-y-1 text-xs text-slate-600">
            {grants.map((g) => (
              <li key={g.email} className="flex justify-between rounded bg-slate-50 px-2.5 py-1">
                <span>{g.email}</span>
                <span className="font-semibold text-emerald-700">{g.scope} · {g.status}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Mastery Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Student Mastery Matrix (HSK 1 Preview)</h2>
        <p className="mt-1 text-xs text-slate-500">
          Backed by Cloudflare D1 (`lesson_progress` &amp; `assignments` tables via tRPC).
        </p>

        <div className="mt-4 overflow-x-auto">
          <table className="w-full border-collapse text-left text-sm">
            <thead>
              <tr className="border-b border-slate-200 text-xs text-slate-500">
                <th className="py-2 pr-4">Student</th>
                {HSK1_LESSONS.slice(0, 5).map((l) => (
                  <th key={l.lesson_num} className="px-2 py-2 text-center">
                    L{String(l.lesson_num).padStart(2, "0")}
                    <div className="text-[11px] font-normal">{l.title_zh}</div>
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {sampleStudents.map((st) => (
                <tr key={st.name} className="border-b border-slate-100">
                  <td className="py-3 pr-4 font-semibold text-slate-800">{st.name}</td>
                  {st.mastery.map((status, idx) => (
                    <td key={idx} className="px-2 py-2 text-center">
                      <span className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${badgeStyle[status]}`}>
                        {status.replace("_", " ")}
                      </span>
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}
