import { notFound } from "next/navigation";
import Link from "next/link";
import { getLesson } from "@hsk/curriculum";
import { LessonWorkspace } from "@/components/LessonWorkspace";

export default async function LessonPage({
  params,
}: {
  params: Promise<{ course: string; num: string }>;
}) {
  const { course, num } = await params;
  const upperCourse = course.toUpperCase();
  if (upperCourse !== "HSK1" && upperCourse !== "HSK2") {
    notFound();
  }
  const lessonNum = Number(num);
  const lesson = getLesson(upperCourse, lessonNum);
  if (!lesson) {
    notFound();
  }

  return (
    <div className="space-y-4">
      <Link href="/" className="inline-block text-sm font-medium text-slate-500 hover:text-red-600">
        ← Back to Skill Tree
      </Link>
      <LessonWorkspace lesson={lesson} />
    </div>
  );
}
