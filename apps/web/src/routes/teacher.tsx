import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import QRCode from "qrcode";
import { HSK1_LESSONS } from "@hsk/curriculum";
import { useSession } from "@hsk/auth/client";

export const Route = createFileRoute("/teacher")({
  component: TeacherDashboardPage,
});

function TeacherDashboardPage() {
  const { data: session, isPending } = useSession();
  const userRole = String((session?.user as Record<string, unknown> | undefined)?.role ?? "student");

  const [studentEmail, setStudentEmail] = useState("");
  const [grantFreeAccess, setGrantFreeAccess] = useState(true);
  const [addedStudents, setAddedStudents] = useState<Array<{ email: string; status: string }>>([]);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");
  const [copied, setCopied] = useState(false);

  // MOOC Video Lesson state
  const [vidCourse, setVidCourse] = useState<"HSK1" | "HSK2">("HSK1");
  const [vidLesson, setVidLesson] = useState(1);
  const [vidTitle, setVidTitle] = useState("");
  const [vidYoutube, setVidYoutube] = useState("");
  const [vidInstructions, setVidInstructions] = useState("");
  const [vidFile, setVidFile] = useState<File | null>(null);
  const [vidStatus, setVidStatus] = useState<string | null>(null);

  // Live Session (Webinar / Group Tuition / 1-on-1) state
  const [sessTitle, setSessTitle] = useState("");
  const [sessType, setSessType] = useState<"webinar" | "group_tuition" | "one_on_one">("webinar");
  const [sessPrice, setSessPrice] = useState("0");
  const [sessDate, setSessDate] = useState("");
  const [sessDesc, setSessDesc] = useState("");
  const [sessPrerecorded, setSessPrerecorded] = useState("");
  const [sessIncludesSoftware, setSessIncludesSoftware] = useState(true);
  const [sessStatus, setSessStatus] = useState<string | null>(null);

  // Custom MOOC Builder state
  const [moocTitle, setMoocTitle] = useState("");
  const [moocSubtitle, setMoocSubtitle] = useState("");
  const [moocLevel, setMoocLevel] = useState("Beginner");
  const [createdMoocId, setCreatedMoocId] = useState<string | null>(null);
  const [modTitle, setModTitle] = useState("");
  const [modUrl, setModUrl] = useState("");
  const [modInstructions, setModInstructions] = useState("");
  const [modFreePreview, setModFreePreview] = useState(true);
  const [moocStatus, setMoocStatus] = useState<string | null>(null);

  // Promo Coupon state
  const [couponCode, setCouponCode] = useState("");
  const [couponDiscount, setCouponDiscount] = useState(20);
  const [couponList, setCouponList] = useState<Array<{ id: string; code: string; discountPercent: number; usesCount: number }>>([]);

  // Live D1 Classroom Data (Students, Progress, Homework)
  const [classesList, setClassesList] = useState<Array<{ id: string; name: string; joinCode: string }>>([]);
  const [liveStudents, setLiveStudents] = useState<
    Array<{
      id: string;
      name: string;
      email: string;
      xp: number;
      progress: Array<{ course: string; lessonNum: number; quizScore: number; masteryStatus: string }>;
    }>
  >([]);
  const [liveAssignments, setLiveAssignments] = useState<
    Array<{
      id: string;
      title: string;
      course: string;
      lessonNum: number;
      skillType: string;
      dueAt: string | null;
      completedBy: string[];
      missingBy: string[];
    }>
  >([]);

  // Assign Homework form
  const [hwTitle, setHwTitle] = useState("");
  const [hwCourse, setHwCourse] = useState<"HSK1" | "HSK2">("HSK1");
  const [hwLesson, setHwLesson] = useState(1);
  const [hwSkill, setHwSkill] = useState<"full_lesson" | "vocab" | "grammar" | "writing" | "quiz" | "video">(
    "full_lesson"
  );
  const [hwDue, setHwDue] = useState("");
  const [hwStatus, setHwStatus] = useState<string | null>(null);

  function loadDashboard() {
    fetch("/api/trpc/classroom.dashboardData")
      .then((r) => (r.ok ? r.json() : null))
      .then(
        (
          json: {
            result?: {
              data?: {
                classes: Array<{ id: string; name: string; joinCode: string }>;
                students: Array<{
                  id: string;
                  name: string;
                  email: string;
                  xp: number;
                  progress: Array<{ course: string; lessonNum: number; quizScore: number; masteryStatus: string }>;
                }>;
                assignments: Array<{
                  id: string;
                  title: string;
                  course: string;
                  lessonNum: number;
                  skillType: string;
                  dueAt: string | null;
                  completedBy: string[];
                  missingBy: string[];
                }>;
              };
            };
          } | null
        ) => {
          if (json?.result?.data) {
            setClassesList(json.result.data.classes);
            setLiveStudents(json.result.data.students);
            setLiveAssignments(json.result.data.assignments);
          }
        }
      )
      .catch(() => {});
  }

  useEffect(() => {
    if (userRole === "teacher" || userRole === "admin" || userRole === "super_admin") {
      loadDashboard();
      fetch("/api/trpc/coupons.listMine")
        .then((r) => (r.ok ? r.json() : null))
        .then(
          (
            json: {
              result?: { data?: Array<{ id: string; code: string; discountPercent: number; usesCount: number }> };
            } | null
          ) => {
            if (json?.result?.data) setCouponList(json.result.data);
          }
        )
        .catch(() => {});
    }
  }, [userRole]);

  const classJoinCode = classesList[0]?.joinCode ?? "H1-9K2M";
  const joinUrl =
    typeof window !== "undefined" ? `${window.location.origin}/join?code=${classJoinCode}` : `/join?code=${classJoinCode}`;

  useEffect(() => {
    if (typeof window === "undefined") return;
    QRCode.toDataURL(joinUrl, { width: 160, margin: 1 })
      .then((url) => setQrDataUrl(url))
      .catch(() => {});
  }, [joinUrl]);

  if (isPending) {
    return (
      <div className="mx-auto max-w-2xl rounded-2xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
        Checking your account permissions...
      </div>
    );
  }

  if (!session?.user) {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <div className="mx-auto inline-flex h-12 w-12 items-center justify-center rounded-xl bg-red-50 text-2xl">
          🔒
        </div>
        <h1 className="mt-4 text-xl font-bold text-slate-900">Teacher Sign In Required</h1>
        <p className="mt-2 text-sm text-slate-600">
          Please sign in with your teacher account to manage classrooms, share your QR invite, and view student progress.
        </p>
        <div className="mt-6 flex justify-center gap-3">
          <Link to="/signin" className="rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700">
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

  if (userRole !== "teacher" && userRole !== "admin" && userRole !== "super_admin") {
    return (
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Instructor Access Only</h1>
        <p className="mt-2 text-sm text-slate-600">
          You are currently signed in as a student ({session.user.email}). This workspace is reserved for your teacher.
        </p>
        <Link
          to="/learn"
          className="mt-5 inline-block rounded-xl bg-red-600 px-5 py-2.5 text-sm font-bold text-white hover:bg-red-700"
        >
          Go to My Lessons →
        </Link>
      </div>
    );
  }

  const badgeStyle: Record<string, string> = {
    mastered: "bg-emerald-500 text-white",
    practicing: "bg-amber-400 text-slate-900",
    needs_help: "bg-rose-500 text-white",
    not_started: "bg-slate-200 text-slate-500",
  };

  return (
    <div className="space-y-8">
      <div>
        <h1 className="text-2xl font-bold text-slate-900">Teacher Classroom &amp; Progress</h1>
        <p className="text-sm text-slate-600">
          Add students by email, let students scan your classroom QR code, and track lesson mastery.
        </p>
      </div>

      {/* QR Invite + Add Student by Email */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="flex items-center gap-5 rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          {qrDataUrl && (
            <img
              src={qrDataUrl}
              alt="Classroom QR Code"
              className="h-32 w-32 shrink-0 rounded-xl border border-slate-200 p-1"
            />
          )}
          <div className="space-y-2">
            <h2 className="text-base font-bold text-slate-900">Student QR Join</h2>
            <p className="text-xs text-slate-600">
              Students scan this QR code with their phone camera (or open your class link) to join automatically.
            </p>
            <button
              type="button"
              onClick={() => {
                navigator.clipboard?.writeText(joinUrl);
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              {copied ? "Copied Join Link!" : "Copy Join Link"}
            </button>
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Add Student to Class</h2>
          <p className="mt-1 text-xs text-slate-500">
            Add a student directly by email—if they haven&apos;t signed up yet, they&apos;ll be linked automatically when they do.
          </p>
          <div className="mt-3 flex gap-2">
            <input
              type="email"
              value={studentEmail}
              onChange={(e) => setStudentEmail(e.target.value)}
              placeholder="student@email.com"
              className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                if (!studentEmail.trim()) return;
                await fetch("/api/trpc/classroom.addStudentByEmail", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({ studentEmail: studentEmail.trim(), grantAccess: grantFreeAccess }),
                });
                setAddedStudents((prev) => [
                  { email: studentEmail.trim(), status: grantFreeAccess ? "Added + Free Access" : "Added" },
                  ...prev,
                ]);
                setStudentEmail("");
              }}
              className="rounded-lg bg-red-600 px-4 py-1.5 text-sm font-semibold text-white hover:bg-red-700"
            >
              Add Student
            </button>
          </div>
          <label className="mt-2.5 flex items-center gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              checked={grantFreeAccess}
              onChange={(e) => setGrantFreeAccess(e.target.checked)}
              className="rounded border-slate-300"
            />
            Also grant free full access (HSK 1 &amp; 2)
          </label>
          {addedStudents.length > 0 && (
            <ul className="mt-3 space-y-1 text-xs text-slate-600">
              {addedStudents.map((s) => (
                <li key={s.email} className="flex justify-between rounded bg-slate-50 px-2.5 py-1">
                  <span>{s.email}</span>
                  <span className="font-semibold text-emerald-700">{s.status}</span>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>

      {/* MOOC Video Lesson + Live Webinars/1-on-1 */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Publish Guided Video Lesson</h2>
          <p className="mt-1 text-xs text-slate-500">
            Attach a YouTube link or upload an MP4 video with step-by-step instructions for any lesson.
          </p>
          <div className="mt-3 space-y-2.5">
            <div className="flex gap-2">
              <select
                value={vidCourse}
                onChange={(e) => setVidCourse(e.target.value as "HSK1" | "HSK2")}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                <option value="HSK1">HSK 1</option>
                <option value="HSK2">HSK 2</option>
              </select>
              <select
                value={vidLesson}
                onChange={(e) => setVidLesson(Number(e.target.value))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    Lesson {String(n).padStart(2, "0")}
                  </option>
                ))}
              </select>
            </div>
            <input
              type="text"
              value={vidTitle}
              onChange={(e) => setVidTitle(e.target.value)}
              placeholder="Video title (e.g. Tone Mastery & Greetings)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="url"
              value={vidYoutube}
              onChange={(e) => setVidYoutube(e.target.value)}
              placeholder="YouTube URL (optional if uploading MP4)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="file"
              accept="video/mp4,video/webm"
              onChange={(e) => setVidFile(e.target.files?.[0] ?? null)}
              className="w-full text-xs text-slate-600"
            />
            <textarea
              rows={3}
              value={vidInstructions}
              onChange={(e) => setVidInstructions(e.target.value)}
              placeholder="Guided instructions for students..."
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                if (!vidTitle.trim()) return;
                setVidStatus("Publishing...");
                let r2Key: string | undefined;
                if (vidFile) {
                  const key = `videos/${vidCourse.toLowerCase()}/l${vidLesson}-${Date.now()}.mp4`;
                  const up = await fetch(`/api/media/${key}`, {
                    method: "PUT",
                    headers: { "Content-Type": vidFile.type || "video/mp4" },
                    body: vidFile,
                  });
                  if (up.ok) r2Key = key;
                }
                const res = await fetch("/api/trpc/mooc.saveLessonVideo", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    course: vidCourse,
                    lessonNum: vidLesson,
                    title: vidTitle.trim(),
                    instructions: vidInstructions.trim() || undefined,
                    externalUrl: vidYoutube.trim() || undefined,
                    r2ObjectKey: r2Key,
                  }),
                });
                setVidStatus(res.ok ? "Published to lesson!" : "Failed to publish.");
              }}
              className="w-full rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Publish Video Lesson
            </button>
            {vidStatus && <p className="text-xs text-emerald-700">{vidStatus}</p>}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Host Webinar, Group Tuition, or 1-on-1</h2>
          <p className="mt-1 text-xs text-slate-500">
            Offer free intro webinars, paid group classes, or premium 1-on-1 coaching sessions.
          </p>
          <div className="mt-3 space-y-2.5">
            <select
              value={sessType}
              onChange={(e) => setSessType(e.target.value as "webinar" | "group_tuition" | "one_on_one")}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            >
              <option value="webinar">Live Webinar (Free or Low-Cost)</option>
              <option value="group_tuition">Group Tuition</option>
              <option value="one_on_one">Premium 1-on-1 Coaching</option>
            </select>
            <input
              type="text"
              value={sessTitle}
              onChange={(e) => setSessTitle(e.target.value)}
              placeholder="Session title (e.g. HSK 1 Speaking Bootcamp)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <div className="flex gap-2">
              <input
                type="datetime-local"
                value={sessDate}
                onChange={(e) => setSessDate(e.target.value)}
                className="flex-1 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
              <input
                type="number"
                min={0}
                value={sessPrice}
                onChange={(e) => setSessPrice(e.target.value)}
                placeholder="Price (₹)"
                className="w-28 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
              />
            </div>
            <textarea
              rows={2}
              value={sessDesc}
              onChange={(e) => setSessDesc(e.target.value)}
              placeholder="What will students learn in this live session?"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="url"
              value={sessPrerecorded}
              onChange={(e) => setSessPrerecorded(e.target.value)}
              placeholder="Prerecorded webinar video URL (optional)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={sessIncludesSoftware}
                onChange={(e) => setSessIncludesSoftware(e.target.checked)}
                className="rounded border-slate-300"
              />
              Includes full software access free upon booking
            </label>
            <button
              type="button"
              onClick={async () => {
                if (!sessTitle.trim() || !sessDate) return;
                const res = await fetch("/api/trpc/sessions.createSession", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title: sessTitle.trim(),
                    sessionType: sessType,
                    description: sessDesc.trim() || undefined,
                    scheduledAtIso: new Date(sessDate).toISOString(),
                    priceInRupees: Number(sessPrice) || 0,
                    prerecordedUrl: sessPrerecorded.trim() || undefined,
                    includesSoftware: sessIncludesSoftware,
                  }),
                });
                setSessStatus(res.ok ? "Session published to Live Classes!" : "Failed to create session.");
              }}
              className="w-full rounded-lg bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700"
            >
              Publish Live Session
            </button>
            {sessStatus && <p className="text-xs text-emerald-700">{sessStatus}</p>}
          </div>
        </section>
      </div>

      {/* Create Custom MOOCs */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Create Your Own MOOC</h2>
        <p className="mt-1 text-xs text-slate-500">
          Launch new courses beyond HSK 1 &amp; 2 (e.g. Tone Bootcamp, Travel Chinese, HSK 3) and add video modules.
        </p>
        <div className="mt-4 grid gap-6 md:grid-cols-2">
          <div className="space-y-2.5">
            <input
              type="text"
              value={moocTitle}
              onChange={(e) => setMoocTitle(e.target.value)}
              placeholder="Course title (e.g. Bengali Speaker's Tone Bootcamp)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="text"
              value={moocSubtitle}
              onChange={(e) => setMoocSubtitle(e.target.value)}
              placeholder="Short subtitle"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <select
              value={moocLevel}
              onChange={(e) => setMoocLevel(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            >
              <option value="Beginner">Beginner</option>
              <option value="HSK 3">HSK 3</option>
              <option value="Conversational">Conversational</option>
            </select>
            <button
              type="button"
              onClick={async () => {
                if (!moocTitle.trim()) return;
                const res = await fetch("/api/trpc/mooc.createMooc", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    title: moocTitle.trim(),
                    subtitle: moocSubtitle.trim() || undefined,
                    level: moocLevel,
                  }),
                });
                const json = (await res.json()) as { result?: { data?: { id: string; slug: string } } };
                if (res.ok && json?.result?.data) {
                  setCreatedMoocId(json.result.data.id);
                  setMoocStatus(`Created course! URL: /mooc/${json.result.data.slug}`);
                }
              }}
              className="w-full rounded-lg bg-slate-900 py-2 text-xs font-bold text-white hover:bg-slate-800"
            >
              Create Course
            </button>
          </div>

          <div className="space-y-2.5">
            <input
              type="text"
              value={modTitle}
              onChange={(e) => setModTitle(e.target.value)}
              placeholder="Module title (e.g. Module 1: 4 Mandarin Tones)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <input
              type="url"
              value={modUrl}
              onChange={(e) => setModUrl(e.target.value)}
              placeholder="YouTube video URL"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <textarea
              rows={2}
              value={modInstructions}
              onChange={(e) => setModInstructions(e.target.value)}
              placeholder="Guided instructions for this module..."
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <label className="flex items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={modFreePreview}
                onChange={(e) => setModFreePreview(e.target.checked)}
                className="rounded border-slate-300"
              />
              Free preview module
            </label>
            <button
              type="button"
              disabled={!createdMoocId || !modTitle.trim()}
              onClick={async () => {
                if (!createdMoocId || !modTitle.trim()) return;
                const res = await fetch("/api/trpc/mooc.addMoocModule", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    moocId: createdMoocId,
                    title: modTitle.trim(),
                    externalUrl: modUrl.trim() || undefined,
                    instructions: modInstructions.trim() || undefined,
                    isFreePreview: modFreePreview,
                  }),
                });
                if (res.ok) {
                  setModTitle("");
                  setModUrl("");
                  setModInstructions("");
                  setMoocStatus("Module added to course!");
                }
              }}
              className="w-full rounded-lg bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700 disabled:opacity-40"
            >
              Add Module to Course
            </button>
          </div>
        </div>
        {moocStatus && <p className="mt-3 text-xs font-semibold text-emerald-700">{moocStatus}</p>}
      </section>

      {/* Assign Homework & Accountability Tracker (Who Did What) */}
      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Assign Homework</h2>
          <p className="mt-1 text-xs text-slate-500">
            Assign any lesson, stroke practice, or quiz with a due date so students know exactly what to finish.
          </p>
          <div className="mt-3 space-y-2.5">
            <input
              type="text"
              value={hwTitle}
              onChange={(e) => setHwTitle(e.target.value)}
              placeholder="Homework title (e.g. Practice Lesson 1 Strokes & Quiz)"
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <div className="flex flex-wrap gap-2">
              <select
                value={hwCourse}
                onChange={(e) => setHwCourse(e.target.value as "HSK1" | "HSK2")}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                <option value="HSK1">HSK 1</option>
                <option value="HSK2">HSK 2</option>
              </select>
              <select
                value={hwLesson}
                onChange={(e) => setHwLesson(Number(e.target.value))}
                className="rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                {Array.from({ length: 15 }, (_, i) => i + 1).map((n) => (
                  <option key={n} value={n}>
                    Lesson {String(n).padStart(2, "0")}
                  </option>
                ))}
              </select>
              <select
                value={hwSkill}
                onChange={(e) =>
                  setHwSkill(
                    e.target.value as "full_lesson" | "vocab" | "grammar" | "writing" | "quiz" | "video"
                  )
                }
                className="flex-1 rounded-lg border border-slate-300 px-2.5 py-1.5 text-sm"
              >
                <option value="full_lesson">Full Lesson</option>
                <option value="vocab">Vocabulary</option>
                <option value="writing">Stroke Practice</option>
                <option value="quiz">Interactive Quiz</option>
                <option value="video">Video &amp; Guide</option>
                <option value="grammar">Grammar</option>
              </select>
            </div>
            <input
              type="date"
              value={hwDue}
              onChange={(e) => setHwDue(e.target.value)}
              className="w-full rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
            />
            <button
              type="button"
              onClick={async () => {
                if (!hwTitle.trim()) return;
                let targetClassId = classesList[0]?.id;
                if (!targetClassId) {
                  const cRes = await fetch("/api/trpc/classroom.createClass", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ name: "My Chinese Class", courseLevel: "BOTH" }),
                  });
                  if (cRes.ok) {
                    const cJson = (await cRes.json()) as { result?: { data?: { id: string } } };
                    targetClassId = cJson?.result?.data?.id;
                  }
                }
                if (!targetClassId) return;
                const res = await fetch("/api/trpc/classroom.assignHomework", {
                  method: "POST",
                  headers: { "Content-Type": "application/json" },
                  body: JSON.stringify({
                    classId: targetClassId,
                    title: hwTitle.trim(),
                    course: hwCourse,
                    lessonNum: hwLesson,
                    skillType: hwSkill,
                    dueAtIso: hwDue ? new Date(hwDue).toISOString() : undefined,
                  }),
                });
                if (res.ok) {
                  setHwTitle("");
                  setHwStatus("Homework assigned!");
                  loadDashboard();
                } else {
                  setHwStatus("Could not assign homework.");
                }
              }}
              className="w-full rounded-lg bg-red-600 py-2 text-xs font-bold text-white hover:bg-red-700"
            >
              Assign Homework
            </button>
            {hwStatus && <p className="text-xs text-emerald-700">{hwStatus}</p>}
          </div>
        </section>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
          <h2 className="text-base font-bold text-slate-900">Homework Accountability (Who Did What)</h2>
          <p className="mt-1 text-xs text-slate-500">
            Instantly see which students finished each assignment and who still needs a reminder.
          </p>
          {liveAssignments.length === 0 ? (
            <p className="mt-4 text-xs text-slate-400">No homework assigned yet.</p>
          ) : (
            <div className="mt-3 space-y-3 max-h-72 overflow-y-auto">
              {liveAssignments.map((a) => (
                <div key={a.id} className="rounded-lg border border-slate-200 p-3 text-xs">
                  <div className="flex items-center justify-between font-bold text-slate-900">
                    <span>{a.title}</span>
                    <span className="text-slate-500">
                      {a.course} L{a.lessonNum}
                    </span>
                  </div>
                  <div className="mt-2 flex flex-wrap gap-1.5">
                    {a.completedBy.map((name) => (
                      <span key={name} className="rounded bg-emerald-100 px-2 py-0.5 font-semibold text-emerald-800">
                        ✓ {name}
                      </span>
                    ))}
                    {a.missingBy.map((name) => {
                      const appOrigin = typeof window !== "undefined" ? window.location.origin : "";
                      const waText = encodeURIComponent(
                        `Hi ${name}! Reminder to complete "${a.title}" (${a.course} Lesson ${a.lessonNum}) before class: ${appOrigin}/lesson/${a.course}/${a.lessonNum}`
                      );
                      return (
                        <a
                          key={name}
                          href={`https://wa.me/?text=${waText}`}
                          target="_blank"
                          rel="noreferrer"
                          title="Send WhatsApp reminder"
                          className="rounded bg-rose-100 px-2 py-0.5 font-semibold text-rose-800 hover:bg-rose-200"
                        >
                          ! {name} · 💬 Remind
                        </a>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Promo Coupons for Instagram Reels & Referrals */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-base font-bold text-slate-900">Promo &amp; Instagram Reel Coupon Codes</h2>
        <p className="mt-1 text-xs text-slate-500">
          Create discount codes (e.g. REEL20) for your Instagram Reels or group batches.
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <input
            type="text"
            value={couponCode}
            onChange={(e) => setCouponCode(e.target.value.toUpperCase())}
            placeholder="Code (e.g. REEL20)"
            className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm uppercase"
          />
          <input
            type="number"
            min={5}
            max={90}
            value={couponDiscount}
            onChange={(e) => setCouponDiscount(Number(e.target.value) || 10)}
            className="w-24 rounded-lg border border-slate-300 px-3 py-1.5 text-sm"
          />
          <span className="self-center text-xs font-semibold text-slate-500">% off</span>
          <button
            type="button"
            onClick={async () => {
              if (!couponCode.trim()) return;
              const res = await fetch("/api/trpc/coupons.create", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: couponCode.trim(), discountPercent: couponDiscount }),
              });
              if (res.ok) {
                const json = (await res.json()) as {
                  result?: { data?: { id: string; code: string; discountPercent: number } };
                };
                if (json?.result?.data) {
                  setCouponList((prev) => [{ ...json.result!.data!, usesCount: 0 }, ...prev]);
                  setCouponCode("");
                }
              }
            }}
            className="rounded-lg bg-slate-900 px-4 py-1.5 text-xs font-bold text-white hover:bg-slate-800"
          >
            Create Code
          </button>
        </div>
        {couponList.length > 0 && (
          <div className="mt-3 flex flex-wrap gap-2">
            {couponList.map((c) => (
              <span key={c.id} className="rounded-full bg-amber-50 px-3 py-1 text-xs font-semibold text-amber-800">
                {c.code} · {c.discountPercent}% off ({c.usesCount} uses)
              </span>
            ))}
          </div>
        )}
      </section>

      {/* Mastery Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Student Mastery Overview</h2>
        <p className="mt-1 text-xs text-slate-500">
          Live progress for every student in your class across HSK 1 lessons.
        </p>

        {liveStudents.length === 0 ? (
          <p className="mt-4 text-sm text-slate-500">
            No students in your roster yet. Add a student by email above or share your QR code!
          </p>
        ) : (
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
                {liveStudents.map((st) => (
                  <tr key={st.id} className="border-b border-slate-100">
                    <td className="py-3 pr-4">
                      <div className="font-semibold text-slate-800">{st.name}</div>
                      <div className="text-xs text-slate-400">{st.email}</div>
                    </td>
                    {HSK1_LESSONS.slice(0, 5).map((l) => {
                      const p = st.progress.find((pr) => pr.course === "HSK1" && pr.lessonNum === l.lesson_num);
                      const status = p?.masteryStatus ?? "not_started";
                      return (
                        <td key={l.lesson_num} className="px-2 py-2 text-center">
                          <span
                            className={`inline-block rounded-md px-2.5 py-1 text-xs font-semibold ${
                              badgeStyle[status] ?? badgeStyle.not_started
                            }`}
                          >
                            {status.replace("_", " ")}
                            {p && p.quizScore > 0 ? ` (${p.quizScore}%)` : ""}
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
