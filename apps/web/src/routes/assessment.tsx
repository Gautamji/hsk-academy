import { useMemo, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { HSK1_LESSONS, HSK2_LESSONS } from "@hsk/curriculum";
import { useSession } from "@hsk/auth/client";

export const Route = createFileRoute("/assessment")({
  component: AssessmentPage,
});

interface AssessQ {
  id: string;
  level: "HSK1" | "HSK2";
  prompt: string;
  stimulus: string;
  choices: string[];
  answer: string;
}

function buildAssessmentQuestions(): AssessQ[] {
  const qs: AssessQ[] = [];
  const hsk1Samples = [HSK1_LESSONS[0], HSK1_LESSONS[3], HSK1_LESSONS[6], HSK1_LESSONS[10], HSK1_LESSONS[13]];
  const hsk2Samples = [HSK2_LESSONS[0], HSK2_LESSONS[3], HSK2_LESSONS[7], HSK2_LESSONS[11], HSK2_LESSONS[14]];

  for (const l of hsk1Samples) {
    const v = l?.vocabulary[0];
    if (!l || !v) continue;
    const others = l.vocabulary.slice(1, 4).map((x) => x.english);
    qs.push({
      id: `a1-${l.lesson_num}`,
      level: "HSK1",
      prompt: "What does this HSK 1 word mean?",
      stimulus: `${v.hanzi} (${v.pinyin})`,
      choices: [v.english, ...others].sort(),
      answer: v.english,
    });
  }

  for (const l of hsk2Samples) {
    const v = l?.vocabulary[0];
    if (!l || !v) continue;
    const others = l.vocabulary.slice(1, 4).map((x) => x.english);
    qs.push({
      id: `a2-${l.lesson_num}`,
      level: "HSK2",
      prompt: "What does this HSK 2 word mean?",
      stimulus: `${v.hanzi} (${v.pinyin})`,
      choices: [v.english, ...others].sort(),
      answer: v.english,
    });
  }

  return qs;
}

function AssessmentPage() {
  const { data: session } = useSession();
  const questions = useMemo(() => buildAssessmentQuestions(), []);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [submitted, setSubmitted] = useState(false);

  const correctCount = questions.filter((q) => answers[q.id] === q.answer).length;
  const scorePercent = Math.round((correctCount / questions.length) * 100);
  const recommendedLevel =
    scorePercent >= 70 ? "HSK 2 (Intermediate)" : scorePercent >= 40 ? "HSK 1 (Lesson 7+)" : "HSK 1 (Lesson 1)";

  async function handleSubmit() {
    setSubmitted(true);
    if (session?.user) {
      await fetch("/api/trpc/assessment.submitAttempt", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          moocSlug: "placement",
          scorePercent,
          totalQuestions: questions.length,
          correctAnswers: correctCount,
          recommendedLevel,
        }),
      }).catch(() => {});
    }
  }

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <h1 className="text-2xl font-bold text-slate-900">Chinese Level Assessment</h1>
        <p className="mt-1 text-sm text-slate-600">
          Take this quick 10-question check so we (and your teacher) know which MOOC level fits you best.
        </p>
      </div>

      {submitted ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
          <div className="text-4xl font-extrabold text-emerald-800">{scorePercent}%</div>
          <h2 className="mt-2 text-xl font-bold text-emerald-900">
            Recommended Starting Point: {recommendedLevel}
          </h2>
          <p className="mt-2 text-sm text-emerald-700">
            You answered {correctCount} out of {questions.length} correctly.
            {session?.user ? " Your result has been saved to your profile." : " Sign in with Google to save your score."}
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <Link to="/learn" className="rounded-xl bg-emerald-700 px-5 py-2.5 text-sm font-bold text-white">
              Go to Recommended MOOC →
            </Link>
            <button
              type="button"
              onClick={() => {
                setAnswers({});
                setSubmitted(false);
              }}
              className="rounded-xl border border-emerald-300 bg-white px-5 py-2.5 text-sm font-semibold text-emerald-800"
            >
              Retake Assessment
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {questions.map((q, idx) => (
            <div key={q.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="text-xs font-bold text-red-600">
                Question {idx + 1} · {q.level}
              </div>
              <div className="mt-1 text-sm font-semibold text-slate-800">{q.prompt}</div>
              <div className="mt-2 text-xl font-bold text-slate-900">{q.stimulus}</div>
              <div className="mt-3 grid gap-2 sm:grid-cols-2">
                {q.choices.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setAnswers((p) => ({ ...p, [q.id]: c }))}
                    className={`rounded-lg border p-2.5 text-left text-sm font-medium transition ${
                      answers[q.id] === c
                        ? "border-red-600 bg-red-50 text-red-800"
                        : "border-slate-200 hover:border-slate-300"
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
            disabled={Object.keys(answers).length < questions.length}
            onClick={handleSubmit}
            className="w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-40"
          >
            Submit Assessment ({Object.keys(answers).length}/{questions.length} answered)
          </button>
        </div>
      )}
    </div>
  );
}
