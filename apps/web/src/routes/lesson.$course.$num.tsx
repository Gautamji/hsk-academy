import { Link, createFileRoute, notFound } from "@tanstack/react-router";
import { getLesson } from "@hsk/curriculum";
import { LessonWorkspace } from "../components/LessonWorkspace";

export const Route = createFileRoute("/lesson/$course/$num")({
  component: LessonPage,
});

function LessonPage() {
  const { course, num } = Route.useParams();
  const upperCourse = course.toUpperCase();
  if (upperCourse !== "HSK1" && upperCourse !== "HSK2") {
    throw notFound();
  }
  const lesson = getLesson(upperCourse, Number(num));
  if (!lesson) {
    throw notFound();
  }

  return (
    <div className="space-y-4">
      <Link to="/" className="inline-block text-sm font-medium text-slate-500 hover:text-red-600">
        ← Back to Skill Tree
      </Link>
      <LessonWorkspace lesson={lesson} />
    </div>
  );
}
