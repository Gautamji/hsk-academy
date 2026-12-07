import { useEffect, useState } from "react";
import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { getLesson } from "@hsk/curriculum";
import { useSession } from "@hsk/auth/client";
import { LessonWorkspace } from "../components/LessonWorkspace";

export const Route = createFileRoute("/lesson/$course/$num")({
  component: LessonPage,
});

function LessonPage() {
  const { course, num } = Route.useParams();
  const upperCourse = course.toUpperCase();
  if (upperCourse !== "HSK1" && upperCourse !== "HSK2" && upperCourse !== "HSK3" && upperCourse !== "HSK4") {
    throw notFound();
  }
  const lessonNum = Number(num);
  const lesson = getLesson(upperCourse, lessonNum);
  if (!lesson) {
    throw notFound();
  }

  const { data: session, isPending } = useSession();
  const [hasAccess, setHasAccess] = useState<boolean>(lessonNum === 1);
  const [checkingAccess, setCheckingAccess] = useState<boolean>(lessonNum !== 1);

  useEffect(() => {
    if (lessonNum === 1) {
      setHasAccess(true);
      setCheckingAccess(false);
      return;
    }
    if (!session?.user) {
      setHasAccess(false);
      setCheckingAccess(false);
      return;
    }
    setCheckingAccess(true);
    fetch("/api/trpc/access.checkMyAccess")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { data?: { hasFullAccess: boolean; scope: string } } } | null) => {
        const data = json?.result?.data;
        if (data?.hasFullAccess && (data.scope === "ALL" || data.scope === upperCourse)) {
          setHasAccess(true);
        } else {
          setHasAccess(false);
        }
      })
      .catch(() => setHasAccess(false))
      .finally(() => setCheckingAccess(false));
  }, [session?.user, lessonNum, upperCourse]);

  if (isPending || checkingAccess) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Loading lesson...
      </div>
    );
  }

  if (!hasAccess) {
    return (
      <div className="mx-auto max-w-xl space-y-5 rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-2xl">
          🔒
        </div>
        <h1 className="text-2xl font-bold text-slate-900">
          Unlock {lesson.course} Lesson {lesson.lesson_num}: {lesson.title_zh}
        </h1>
        <p className="text-sm text-slate-600">
          Lesson 1 is open as a free preview.{" "}
          {!session?.user
            ? "Sign in with Google and subscribe—or book a live class (which includes software access free!)."
            : "Subscribe to unlock all 30 lessons, or book a live class to get full software access included."}
        </p>
        <div className="flex flex-wrap justify-center gap-3 pt-2">
          {!session?.user ? (
            <Link to="/signin" className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700">
              Sign In with Google
            </Link>
          ) : (
            <>
              <Link to="/pricing" className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700">
                Get Software Access
              </Link>
              <Link
                to="/sessions"
                className="rounded-xl border border-slate-300 px-5 py-2.5 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Book Live Classes (Software Free!)
              </Link>
            </>
          )}
        </div>
        <Link to="/learn" className="inline-block text-xs font-medium text-slate-400 hover:text-red-600">
          ← Back to MOOCs
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Link to="/learn" className="inline-block text-sm font-medium text-slate-500 hover:text-red-600">
          ← Back to MOOCs
        </Link>
        {lessonNum === 1 && (
          <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
            Free Preview
          </span>
        )}
      </div>
      <LessonWorkspace lesson={lesson} />
    </div>
  );
}
