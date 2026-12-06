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

  const [inviteCode, setInviteCode] = useState("");
  const [inviteMessage, setInviteMessage] = useState<string | null>(null);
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
  const [sessStatus, setSessStatus] = useState<string | null>(null);

  const classJoinCode = "H1-9K2M";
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
      <div className="mx-auto max-w-lg rounded-2xl border border-slate-200 bg-white p-8 shadow-xs">
        <h1 className="text-xl font-bold text-slate-900">Teacher Access Onboarding</h1>
        <p className="mt-2 text-sm text-slate-600">
          You are currently signed in as a <strong>Student</strong> ({session.user.email}). Enter an admin-issued
          teacher invite code to activate your teacher classroom.
        </p>
        <div className="mt-4 flex gap-2">
          <input
            type="text"
            value={inviteCode}
            onChange={(e) => setInviteCode(e.target.value)}
            placeholder="Enter invite code (e.g. TCH-XXXXXX)"
            className="flex-1 rounded-xl border border-slate-300 px-3.5 py-2 text-sm"
          />
          <button
            type="button"
            onClick={async () => {
              setInviteMessage(null);
              const res = await fetch("/api/trpc/teacherOnboarding.claimInvite", {
                method: "POST",
                headers: { "Content-Type": "application/json" },
                body: JSON.stringify({ code: inviteCode }),
              });
              if (res.ok) {
                window.location.reload();
              } else {
                setInviteMessage("Invalid or already claimed invite code.");
              }
            }}
            className="rounded-xl bg-slate-900 px-4 py-2 text-sm font-semibold text-white hover:bg-slate-800"
          >
            Activate
          </button>
        </div>
        {inviteMessage && <p className="mt-2 text-xs text-rose-600">{inviteMessage}</p>}
      </div>
    );
  }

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

      {/* Mastery Matrix */}
      <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-xs">
        <h2 className="text-lg font-bold text-slate-900">Student Mastery Overview</h2>
        <p className="mt-1 text-xs text-slate-500">
          See at a glance which lessons each student has mastered, is practicing, or needs help with.
        </p>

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
