import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { HSK1_LESSONS, HSK2_LESSONS, HSK3_LESSONS, HSK4_LESSONS } from "@hsk/curriculum";
import { useSession } from "@hsk/auth/client";

export const Route = createFileRoute("/learn")({
  component: LearnPathPage,
});

function LearnPathPage() {
  const { data: session } = useSession();
  const [teacherEmail, setTeacherEmail] = useState("");
  const [teacherMsg, setTeacherMsg] = useState<string | null>(null);
  const [myTeachers, setMyTeachers] = useState<Array<{ className: string; teacherName: string; teacherEmail: string }>>(
    []
  );
  const [myAssignments, setMyAssignments] = useState<
    Array<{
      id: string;
      title: string;
      course: "HSK1" | "HSK2";
      lessonNum: number;
      skillType: string;
      dueAt: string | null;
      completed: boolean;
      quizScore: number;
    }>
  >([]);

  const [hasFullAccess, setHasFullAccess] = useState(false);
  const [leaderboard, setLeaderboard] = useState<Array<{ id: string; name: string; xp: number; streakDays: number }>>([]);
  const [customMoocs, setCustomMoocs] = useState<
    Array<{ id: string; slug: string; title: string; subtitle: string | null; level: string }>
  >([]);

  useEffect(() => {
    fetch("/api/trpc/mooc.listMoocs")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          json: {
            result?: { data?: Array<{ id: string; slug: string; title: string; subtitle: string | null; level: string }> };
          } | null
        ) => {
          if (json?.result?.data) setCustomMoocs(json.result.data);
        }
      )
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (!session?.user) {
      setHasFullAccess(false);
      return;
    }
    fetch("/api/trpc/access.checkMyAccess")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { data?: { hasFullAccess: boolean } } } | null) => {
        if (json?.result?.data?.hasFullAccess) setHasFullAccess(true);
      })
      .catch(() => {});

    fetch("/api/trpc/classroom.leaderboard")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          json: {
            result?: { data?: Array<{ id: string; name: string; xp: number; streakDays: number }> };
          } | null
        ) => {
          if (json?.result?.data) setLeaderboard(json.result.data);
        }
      )
      .catch(() => {});
    fetch("/api/trpc/classroom.myTeachers")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { data?: Array<{ className: string; teacherName: string; teacherEmail: string }> } } | null) => {
        if (json?.result?.data) setMyTeachers(json.result.data);
      })
      .catch(() => {});

    fetch("/api/trpc/classroom.myAssignments")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          json: {
            result?: {
              data?: Array<{
                id: string;
                title: string;
                course: "HSK1" | "HSK2";
                lessonNum: number;
                skillType: string;
                dueAt: string | null;
                completed: boolean;
                quizScore: number;
              }>;
            };
          } | null
        ) => {
          if (json?.result?.data) setMyAssignments(json.result.data);
        }
      )
      .catch(() => {});
  }, [session?.user]);

  const courses = [
    {
      id: "HSK1",
      label: "HSK 1 — Foundations",
      subtitle: "15 Lessons · 330 Essential Words · Greetings, Numbers, Daily Life",
      lessons: HSK1_LESSONS,
    },
    {
      id: "HSK2",
      label: "HSK 2 — Everyday Conversations",
      subtitle: "15 Lessons · 214 New Words · Travel, Food, Hobbies, Comparisons",
      lessons: HSK2_LESSONS,
    },
    {
      id: "HSK3",
      label: "HSK 3 — Intermediate Fluency",
      subtitle: "18 Lessons · 491 Words · Work, Travel, Stories & Complex Grammar",
      lessons: HSK3_LESSONS,
    },
    {
      id: "HSK4",
      label: "HSK 4 (4A & 4B) — Upper Intermediate",
      subtitle: "20 Lessons · 836 Words · Culture, Society, Idioms & Formal Mandarin",
      lessons: HSK4_LESSONS,
    },
  ] as const;

  return (
    <div className="space-y-10">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Your Chinese Learning Path</h1>
          <p className="mt-1 text-sm text-slate-600">
            Pick any lesson below to study vocabulary, practice dialogues, trace character strokes, and take quizzes.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link
            to="/assessment"
            className="rounded-xl border border-slate-300 bg-white px-4 py-2 text-sm font-bold text-slate-800 hover:bg-slate-50"
          >
            Take Level Assessment
          </Link>
          <Link
            to="/flashcards"
            className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
          >
            Review Flashcards
          </Link>
        </div>
      </div>

      {/* Add a Teacher (Khan Academy Coaches style) */}
      {session?.user && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-bold text-slate-900">My Teachers</h2>
              <p className="text-xs text-slate-500">
                Add a teacher by their email (or scan their classroom QR code) to receive assignments.
              </p>
            </div>
            <div className="flex gap-2">
              <input
                type="email"
                value={teacherEmail}
                onChange={(e) => setTeacherEmail(e.target.value)}
                placeholder="teacher@email.com"
                className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <button
                type="button"
                onClick={async () => {
                  setTeacherMsg(null);
                  const res = await fetch("/api/trpc/classroom.addTeacherByEmail", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ teacherEmail: teacherEmail.trim() }),
                  });
                  if (res.ok) {
                    const json = (await res.json()) as {
                      result?: { data?: { teacherName: string; className: string } };
                    };
                    if (json?.result?.data) {
                      setMyTeachers((prev) => [
                        {
                          teacherName: json.result!.data!.teacherName,
                          className: json.result!.data!.className,
                          teacherEmail: teacherEmail.trim(),
                        },
                        ...prev,
                      ]);
                      setTeacherEmail("");
                      setTeacherMsg("Teacher added!");
                    }
                  } else {
                    setTeacherMsg("No teacher found with that email.");
                  }
                }}
                className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
              >
                Add Teacher
              </button>
            </div>
          </div>
          {teacherMsg && <p className="mt-2 text-xs text-slate-600">{teacherMsg}</p>}
          {myTeachers.length > 0 && (
            <div className="mt-3 flex flex-wrap gap-2">
              {myTeachers.map((t, i) => (
                <span key={i} className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-800">
                  {t.teacherName} · {t.className}
                </span>
              ))}
            </div>
          )}

          {myAssignments.length > 0 && (
            <div className="mt-5 border-t border-slate-100 pt-4">
              <h3 className="text-sm font-bold text-slate-900">Your Assigned Homework</h3>
              <div className="mt-2.5 grid gap-2.5 sm:grid-cols-2">
                {myAssignments.map((a) => (
                  <Link
                    key={a.id}
                    to="/lesson/$course/$num"
                    params={{ course: a.course, num: String(a.lessonNum) }}
                    className={`flex items-center justify-between rounded-xl border p-3 transition ${
                      a.completed
                        ? "border-emerald-200 bg-emerald-50/50"
                        : "border-amber-200 bg-amber-50/50 hover:border-red-300"
                    }`}
                  >
                    <div>
                      <div className="text-sm font-bold text-slate-900">{a.title}</div>
                      <div className="text-xs text-slate-500">
                        {a.course} Lesson {a.lessonNum} · {a.skillType.replace("_", " ")}
                        {a.dueAt ? ` · Due ${new Date(a.dueAt).toLocaleDateString()}` : ""}
                      </div>
                    </div>
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-bold ${
                        a.completed ? "bg-emerald-600 text-white" : "bg-amber-400 text-slate-900"
                      }`}
                    >
                      {a.completed ? "Done ✓" : "Start →"}
                    </span>
                  </Link>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {leaderboard.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Weekly Class Leaderboard 🏆</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {leaderboard.slice(0, 5).map((st, idx) => (
              <div key={st.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <span className="font-bold text-slate-800">
                  #{idx + 1} {st.name}
                </span>
                <span className="font-extrabold text-amber-600">⚡ {st.xp}</span>
              </div>
            ))}
          </div>
        </section>
      )}

      {courses.map((course) => (
        <section key={course.id} className="space-y-4">
          <div className="border-b border-slate-200 pb-2">
            <h2 className="text-xl font-bold text-slate-900">{course.label}</h2>
            <p className="text-sm text-slate-500">{course.subtitle}</p>
          </div>

          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {course.lessons.map((lesson) => {
              const exCount = lesson.exercises.reduce((sum, ex) => sum + ex.items.length, 0);
              return (
                <Link
                  key={`${course.id}-${lesson.lesson_num}`}
                  to="/lesson/$course/$num"
                  params={{ course: course.id, num: String(lesson.lesson_num) }}
                  className="group rounded-xl border border-slate-200 bg-white p-4 shadow-xs transition hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md"
                >
                  <div className="flex items-center justify-between">
                    <span className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">
                      Lesson {String(lesson.lesson_num).padStart(2, "0")}
                    </span>
                    <span className="text-xs font-medium text-slate-400 group-hover:text-red-600">
                      {lesson.lesson_num === 1 ? "Free Preview →" : hasFullAccess ? "Open →" : "🔒 Locked"}
                    </span>
                  </div>
                  <h3 className="mt-3 text-lg font-bold text-slate-900">{lesson.title_zh}</h3>
                  <p className="text-sm text-slate-600">{lesson.title_en}</p>
                  <div className="mt-4 flex flex-wrap gap-2 text-xs text-slate-500">
                    <span className="rounded bg-slate-100 px-2 py-0.5">{lesson.vocabulary.length} words</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5">{lesson.grammar.length} grammar</span>
                    <span className="rounded bg-slate-100 px-2 py-0.5">{exCount} exercises</span>
                  </div>
                </Link>
              );
            })}
          </div>
        </section>
      ))}
      {customMoocs.length > 0 && (
        <section className="space-y-4">
          <div className="border-b border-slate-200 pb-2">
            <h2 className="text-xl font-bold text-slate-900">Additional Courses &amp; Workshops</h2>
            <p className="text-sm text-slate-500">Special courses created by your instructor.</p>
          </div>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {customMoocs.map((m) => (
              <Link
                key={m.id}
                to="/mooc/$slug"
                params={{ slug: m.slug }}
                className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs transition hover:-translate-y-0.5 hover:border-red-300 hover:shadow-md"
              >
                <span className="rounded bg-amber-50 px-2.5 py-0.5 text-xs font-bold text-amber-800">{m.level}</span>
                <h3 className="mt-3 text-lg font-bold text-slate-900">{m.title}</h3>
                {m.subtitle && <p className="mt-1 text-sm text-slate-600">{m.subtitle}</p>}
              </Link>
            ))}
          </div>
        </section>
      )}

      {leaderboard.length > 0 && (
        <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Weekly Class Leaderboard 🏆</h2>
          <div className="mt-3 grid gap-2 sm:grid-cols-2 lg:grid-cols-5">
            {leaderboard.slice(0, 5).map((st, idx) => (
              <div key={st.id} className="flex items-center justify-between rounded-xl bg-slate-50 px-3 py-2 text-xs">
                <span className="font-bold text-slate-800">
                  #{idx + 1} {st.name}
                </span>
                <span className="font-extrabold text-amber-600">⚡ {st.xp}</span>
              </div>
            ))}
          </div>
        </section>
      )}
    </div>
  );
}
