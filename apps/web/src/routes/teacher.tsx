import { useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { HSK1_LESSONS } from "@hsk/curriculum";
import { useSession } from "@hsk/auth/client";

export const Route = createFileRoute("/teacher")({
  component: TeacherDashboardPage,
});

function TeacherDashboardPage() {
  const { data: session, isPending } = useSession();
  const userRole = String((session?.user as Record<string, unknown> | undefined)?.role ?? "student");

  const [inviteCode, setInviteCode] = useState("");
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);
  const [grantEmail, setGrantEmail] = useState("");
  const [grantScope, setGrantScope] = useState<"ALL" | "HSK1" | "HSK2">("ALL");
  const [grants, setGrants] = useState<Array<{ email: string; scope: string; status: string }>>([]);

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Checking your account permissions...
      </div>
    );
  }

  // 1. Not signed in -> Gate behind Sign In
  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-2xl">
          🔒
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Teacher Sign In Required</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please sign in with your teacher account to manage classrooms, assign homework, and view student progress.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link
            to="/signin"
            className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700"
          >
            Sign In
          </Link>
          <Link
            to="/learn"
            className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            Back to Lessons
          </Link>
        </div>
      </div>
    );
  }

  // 2. Signed in as student -> Offer Teacher Invite Code onboarding
  if (userRole !== "teacher" && userRole !== "admin" && userRole !== "super_admin") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Teacher Access Onboarding</h1>
        <p className="mt-2 text-sm text-slate-600">
          You are currently signed in as a <strong>Student</strong> ({session.user.email}). Enter an admin-issued
          teacher invite code to activate your teacher classroom.
        </p>
        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="Enter invite code (e.g. TCH-XXXXXX)"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              setInviteMessage(null);
              const res = await fetch("/api/trpc/teacherOnboarding.claimInvite", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: inviteCode }),
              });
              if (res.ok) {
                window.location.reload();
              } else {
                setInviteMessage("Invalid or already claimed invite code.");
              }
            }}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Activate
          </button>
        </div>
        {inviteMessage && <p className="mt-2 text-xs text-rose-600">{inviteMessage}</p>}
      </div>
    );
  }

  // 3. Teacher / Admin / Super Admin view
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
          <h1 className="text-2xl font-bold text-slate-900">Teacher Classroom &amp; Progress</h1>
          <p className="text-sm text-slate-600">
            Track student mastery across every lesson, assign homework, and grant free class access in one click.
          </p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm">
          Signed in as <span className="font-bold text-red-700">{session.user.name}</span> ({userRole})
        </div>
      </div>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Grant Free Access to Student</h2>
        <p className="mt-1 text-xs text-slate-500">
          Grant full HSK 1/2 access to any student by email without requiring a paid subscription.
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
            onClick={async () => {
              if (!grantEmail.trim()) return;
              await fetch("/api/trpc/access.grantStudentAccess", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ studentEmail: grantEmail.trim(), courseScope: grantScope }),
              });
              setGrants((prev) => [{ email: grantEmail.trim(), scope: grantScope, status: "active" }, ...prev]);
              setGrantEmail("");
            }}
            className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
          >
            Grant Access
          </button>
        </div>
        {grants.length > 0 && (
          <ul className="mt-3 space-y-1 text-xs text-slate-600">
            {grants.map((g) => (
              <li key={g.email} className="flex justify-between rounded bg-slate-50 px-2.5 py-1">
                <span>{g.email}</span>
                <span className="font-semibold text-emerald-700">{g.scope} · {g.status}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Student Mastery Overview</h2>
        <p className="mt-1 text-xs text-slate-500">
          See at a glance which lessons each student has mastered, is practicing, or needs help with.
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
