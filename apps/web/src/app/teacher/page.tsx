import { HSK1_LESSONS } from "@hsk/curriculum";

export default function TeacherDashboardPage() {
  // Sample preview data demonstrating the Khan Academy-style Mastery Grid wired to @hsk/db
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
            Manage classrooms, assign HSK lessons or stroke-practice homework, and monitor student mastery.
          </p>
        </div>
        <div className="rounded-xl border border-red-200 bg-red-50 px-4 py-2 text-sm">
          Class Code: <span className="font-mono font-bold text-red-700">H1-9K2M</span>
        </div>
      </div>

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
                    <div className="font-normal text-[11px]">{l.title_zh}</div>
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
