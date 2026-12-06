import { Link, createFileRoute } from "@tanstack/react-router";
import { HSK1_LESSONS, HSK2_LESSONS } from "@hsk/curriculum";

export const Route = createFileRoute("/")({
  component: HomePage,
});

function HomePage() {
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
  ] as const;

  return (
    <div className="space-y-10">
      {/* Guided Hero */}
      <section className="rounded-2xl bg-gradient-to-r from-red-600 to-rose-600 p-6 text-white shadow-sm sm:p-8">
        <div className="max-w-2xl">
          <span className="inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-semibold tracking-wide uppercase">
            Interactive Mandarin Course
          </span>
          <h1 className="mt-3 text-2xl font-bold sm:text-4xl">
            Learn Chinese, One Bite-Sized Lesson at a Time
          </h1>
          <p className="mt-3 text-sm text-red-50 sm:text-base">
            Listen to native pronunciation, trace characters with your finger, practice real-life dialogues,
            and lock in every word with smart flashcards.
          </p>
          <div className="mt-5 flex flex-wrap gap-3">
            <Link
              to="/lesson/$course/$num"
              params={{ course: "HSK1", num: "1" }}
              className="rounded-xl bg-white px-5 py-2.5 text-sm font-bold text-red-700 shadow-xs transition hover:bg-red-50"
            >
              Start Lesson 1 →
            </Link>
            <Link
              to="/flashcards"
              className="rounded-xl border border-white/40 bg-white/10 px-5 py-2.5 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              Practice Flashcards
            </Link>
          </div>
        </div>
      </section>

      {/* Guided 3-Step Flow */}
      <section className="grid gap-4 sm:grid-cols-3">
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-red-600">Step 1 · Learn</div>
          <div className="mt-1 font-bold text-slate-900">Words &amp; Dialogues</div>
          <p className="mt-1 text-xs text-slate-600">
            Tap any word or conversation line to hear Mandarin audio and toggle Pinyin anytime.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-red-600">Step 2 · Write &amp; Quiz</div>
          <div className="mt-1 font-bold text-slate-900">Trace Strokes &amp; Practice</div>
          <p className="mt-1 text-xs text-slate-600">
            Follow stroke-order animations with your finger and test yourself with fill-in-the-blank quizzes.
          </p>
        </div>
        <div className="rounded-xl border border-slate-200 bg-white p-4">
          <div className="text-xs font-bold uppercase tracking-wide text-red-600">Step 3 · Remember</div>
          <div className="mt-1 font-bold text-slate-900">Smart Flashcards</div>
          <p className="mt-1 text-xs text-slate-600">
            Review due words in minutes a day so you never forget what you&apos;ve learned.
          </p>
        </div>
      </section>

      {/* Learning Path */}
      {courses.map((course) => (
        <section key={course.id} className="space-y-4">
          <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-slate-200 pb-2">
            <div>
              <h2 className="text-xl font-bold text-slate-900">{course.label}</h2>
              <p className="text-sm text-slate-500">{course.subtitle}</p>
            </div>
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
                      Open Lesson →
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
    </div>
  );
}
