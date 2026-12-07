import { useEffect, useState } from "react";
import { Link, createFileRoute } from "@tanstack/react-router";
import { useSession } from "@hsk/auth/client";

export const Route = createFileRoute("/mooc/$slug")({
  component: CustomMoocPage,
});

interface MoocModule {
  id: string;
  orderIndex: number;
  title: string;
  instructions: string | null;
  externalUrl: string | null;
  r2ObjectKey: string | null;
  isFreePreview: boolean;
}

function toYouTubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
  } catch {
    return null;
  }
  return null;
}

function CustomMoocPage() {
  const { slug } = Route.useParams();
  const { data: session } = useSession();
  const [course, setCourse] = useState<{ title: string; subtitle: string | null; level: string } | null>(null);
  const [modules, setModules] = useState<MoocModule[]>([]);
  const [hasAccess, setHasAccess] = useState(false);

  useEffect(() => {
    const inputJson = encodeURIComponent(JSON.stringify({ slug }));
    fetch(`/api/trpc/mooc.getMoocBySlug?input=${inputJson}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { data?: { course: { title: string; subtitle: string | null; level: string }; modules: MoocModule[] } } } | null) => {
        if (json?.result?.data) {
          setCourse(json.result.data.course);
          setModules(json.result.data.modules);
        }
      })
      .catch(() => {});
  }, [slug]);

  useEffect(() => {
    if (!session?.user) return;
    fetch("/api/trpc/access.checkMyAccess")
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { data?: { hasFullAccess: boolean } } } | null) => {
        if (json?.result?.data?.hasFullAccess) setHasAccess(true);
      })
      .catch(() => {});
  }, [session?.user]);

  if (!course) {
    return <div className="p-8 text-center text-sm text-slate-500">Loading course...</div>;
  }

  return (
    <div className="space-y-6">
      <Link to="/learn" className="inline-block text-sm font-medium text-slate-500 hover:text-red-600">
        ← Back to MOOCs
      </Link>
      <div className="rounded-2xl border border-slate-200 bg-white p-6">
        <span className="rounded bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">{course.level}</span>
        <h1 className="mt-2 text-2xl font-bold text-slate-900">{course.title}</h1>
        {course.subtitle && <p className="mt-1 text-sm text-slate-600">{course.subtitle}</p>}
      </div>

      <div className="space-y-4">
        {modules.map((m) => {
          const unlocked = hasAccess || m.isFreePreview || m.orderIndex === 1;
          const ytEmbed = m.externalUrl ? toYouTubeEmbed(m.externalUrl) : null;
          return (
            <div key={m.id} className="rounded-xl border border-slate-200 bg-white p-5">
              <div className="flex items-center justify-between">
                <h2 className="text-lg font-bold text-slate-900">
                  Module {m.orderIndex}: {m.title}
                </h2>
                {m.isFreePreview || m.orderIndex === 1 ? (
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-emerald-700">
                    Free Preview
                  </span>
                ) : !unlocked ? (
                  <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-bold text-slate-600">
                    🔒 Locked
                  </span>
                ) : null}
              </div>

              {!unlocked ? (
                <div className="mt-3 flex flex-wrap items-center justify-between gap-3 rounded-xl bg-slate-50 p-4 text-sm text-slate-600">
                  <span>Sign in and subscribe—or book a live class—to unlock this module.</span>
                  <Link to="/pricing" className="rounded-lg bg-red-600 px-4 py-1.5 text-xs font-bold text-white">
                    Unlock Course
                  </Link>
                </div>
              ) : (
                <div className="mt-4 space-y-3">
                  {ytEmbed ? (
                    <div className="aspect-video overflow-hidden rounded-xl bg-black">
                      <iframe src={ytEmbed} title={m.title} className="h-full w-full" allowFullScreen />
                    </div>
                  ) : m.r2ObjectKey ? (
                    <video controls className="w-full rounded-xl bg-black" src={`/api/media/${m.r2ObjectKey}`} />
                  ) : null}
                  {m.instructions && (
                    <div className="rounded-xl bg-slate-50 p-4 text-sm whitespace-pre-line text-slate-700">
                      {m.instructions}
                    </div>
                  )}
                </div>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
}
