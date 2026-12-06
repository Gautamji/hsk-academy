import { Link, createFileRoute } from "@tanstack/react-router";
import { HSK1_LESSONS, HSK2_LESSONS } from "@hsk/curriculum";

export const Route = createFileRoute("/learn")({
  component: LearnPathPage,
});

function LearnPathPage() {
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
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">Your Chinese Learning Path</h1>
          <p className="mt-1 text-sm text-slate-600">
            Pick any lesson below to study vocabulary, practice dialogues, trace character strokes, and take quizzes.
          </p>
        </div>
        <Link
          to="/flashcards"
          className="rounded-xl bg-red-600 px-4 py-2 text-sm font-bold text-white hover:bg-red-700"
        >
          Review Flashcards
        </Link>
      </div>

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
