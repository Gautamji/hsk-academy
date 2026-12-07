import { useEffect, useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { HSK1_LESSONS, HSK2_LESSONS, HSK3_LESSONS, HSK4_LESSONS } from "@hsk/curriculum";
import { useSession } from "@hsk/auth/client";

export const Route = createFileRoute("/mock-exam")({
  component: MockExamPage,
});

function MockExamPage() {
  const { data: session } = useSession();
  const [level, setLevel] = useState<"HSK1" | "HSK2" | "HSK3" | "HSK4">("HSK1");
  const [started, setStarted] = useState(false);
  const [secondsLeft, setSecondsLeft] = useState(15 * 60);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [finished, setFinished] = useState(false);

  const questions = useMemo(() => {
    const src =
      level === "HSK1"
        ? HSK1_LESSONS
        : level === "HSK2"
          ? HSK2_LESSONS
          : level === "HSK3"
            ? HSK3_LESSONS
            : HSK4_LESSONS;
    const out: Array<{ id: string; prompt: string; choices: string[]; answer: string }> = [];
    for (const l of src) {
      const v = l.vocabulary[0];
      if (!v) continue;
      const others = l.vocabulary.slice(1, 4).map((x) => x.english);
      if (others.length < 3) continue;
      out.push({
        id: `${level}-${l.lesson_num}`,
        prompt: `${v.hanzi} (${v.pinyin})`,
        choices: [v.english, ...others].sort(),
        answer: v.english,
      });
    }
    return out;
  }, [level]);

  useEffect(() => {
    if (!started || finished) return;
    const timer = setInterval(() => {
      setSecondsLeft((s) => {
        if (s <= 1) {
          setFinished(true);
          return 0;
        }
        return s - 1;
      });
    }, 1000);
    return () => clearInterval(timer);
  }, [started, finished]);

  const correctCount = questions.filter((q) => answers[q.id] === q.answer).length;
  const scorePct = questions.length > 0 ? Math.round((correctCount / questions.length) * 100) : 0;
  const passed = scorePct >= 70;

  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Timed HSK Mock Exam</h1>
          <p className="text-sm text-slate-600">Score 70% or higher within 15 minutes to earn your certificate.</p>
        </div>
        {started && !finished && (
          <div className="rounded-xl bg-red-50 px-4 py-2 font-mono text-lg font-extrabold text-red-700">
            {String(mins).padStart(2, "0")}:{String(secs).padStart(2, "0")}
          </div>
        )}
      </div>

      {!started ? (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center space-y-4">
          <div className="flex flex-wrap justify-center gap-3">
            {(["HSK1", "HSK2", "HSK3", "HSK4"] as const).map((lv) => (
              <button
                key={lv}
                type="button"
                onClick={() => setLevel(lv)}
                className={`rounded-xl px-5 py-2.5 text-sm font-bold ${
                  level === lv ? "bg-red-600 text-white" : "border border-slate-300 text-slate-700"
                }`}
              >
                {lv} Mock Exam ({questions.length} Qs)
              </button>
            ))}
          </div>
          <button
            type="button"
            onClick={() => {
              setSecondsLeft(15 * 60);
              setAnswers({});
              setFinished(false);
              setStarted(true);
            }}
            className="rounded-xl bg-slate-900 px-8 py-3 text-sm font-bold text-white hover:bg-slate-800"
          >
            Start 15-Minute Exam →
          </button>
        </div>
      ) : finished ? (
        <div className="space-y-6">
          <div
            className={`rounded-2xl border p-8 text-center ${
              passed ? "border-emerald-300 bg-emerald-50" : "border-amber-200 bg-amber-50"
            }`}
          >
            <div className="text-4xl font-extrabold">{scorePct}%</div>
            <h2 className="mt-2 text-xl font-bold">
              {passed ? `Congratulations! You Passed ${level}!` : "Keep Practicing — Almost There!"}
            </h2>
            <p className="mt-1 text-sm text-slate-700">
              {correctCount} out of {questions.length} correct.
            </p>
          </div>

          {passed && (
            <div className="rounded-2xl border-4 border-double border-red-700 bg-white p-8 text-center shadow-sm">
              <div className="text-xs font-bold uppercase tracking-widest text-red-600">Certificate of Completion</div>
              <h3 className="mt-3 text-2xl font-extrabold text-slate-900">
                {session?.user?.name ?? "HSK Academy Student"}
              </h3>
              <p className="mt-2 text-sm text-slate-600">
                has successfully passed the <strong>{level} Mock Examination</strong> with a score of{" "}
                <strong>{scorePct}%</strong> on {new Date().toLocaleDateString()}.
              </p>
              <button
                type="button"
                onClick={() => window.print()}
                className="mt-5 rounded-xl bg-red-600 px-5 py-2 text-xs font-bold text-white hover:bg-red-700 print:hidden"
              >
                Print / Save Certificate PDF
              </button>
            </div>
          )}

          <div className="flex justify-center gap-3 print:hidden">
            <button
              type="button"
              onClick={() => setStarted(false)}
              className="rounded-xl border border-slate-300 px-5 py-2 text-sm font-semibold"
            >
              Try Another Exam
            </button>
            <Link to="/learn" className="rounded-xl bg-slate-900 px-5 py-2 text-sm font-bold text-white">
              Back to Lessons
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-bold text-red-600">Question {idx + 1}</div>
              <div className="mt-1 text-xl font-bold text-slate-900">{q.prompt}</div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.choices.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [q.id]: c }))}
                    className={`rounded-lg border p-2.5 text-left text-sm font-medium ${
                      answers[q.id] === c ? "border-red-600 bg-red-50 text-red-800" : "border-slate-200"
                    }`}
                  >
                    {c}
                  </button>
                ))}
              </div>
            </div>
          ))}
          <button
            type="button"
            onClick={() => setFinished(true)}
            className="w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700"
          >
            Submit Mock Exam
          </button>
        </div>
      )}
    </div>
  );
}
