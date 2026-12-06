import { useEffect } from "react";
import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { signOut, useSession } from "@hsk/auth/client";
import appCss from "../styles/app.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#dc2626" },
      { title: "HSK Academy — Learn Mandarin Chinese (HSK 1 & 2)" },
    ],
    links: [
      { rel: "stylesheet", href: appCss },
      { rel: "manifest", href: "/manifest.webmanifest" },
      { rel: "icon", href: "/icon.svg" },
    ],
  }),
  component: RootLayout,
});

function RootLayout() {
  const { data: session } = useSession();
  const role = String((session?.user as Record<string, unknown> | undefined)?.role ?? "student");
  const isTeacherOrAbove = role === "teacher" || role === "admin" || role === "super_admin";
  const isAdminOrAbove = role === "admin" || role === "super_admin";

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <html lang="en">
      <head>
        <HeadContent />
      </head>
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link to="/" className="flex items-center gap-2 text-lg font-bold text-red-700">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 font-bold text-white">
                汉
              </span>
              <span>HSK Academy</span>
            </Link>
            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link to="/learn" className="text-slate-700 hover:text-red-600">
                Lessons
              </Link>
              <Link to="/flashcards" className="text-slate-700 hover:text-red-600">
                Flashcards
              </Link>
              <Link to="/sessions" className="text-slate-700 hover:text-red-600">
                Live Classes
              </Link>
              <Link to="/pricing" className="text-slate-700 hover:text-red-600">
                Plans
              </Link>
              {isTeacherOrAbove && (
                <Link to="/teacher" className="text-slate-700 hover:text-red-600">
                  Teacher
                </Link>
              )}
              {isAdminOrAbove && (
                <Link to="/admin" className="text-slate-700 hover:text-red-600">
                  Admin
                </Link>
              )}
              {session?.user ? (
                <div className="flex items-center gap-2">
                  <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 sm:inline-block">
                    {session.user.name}
                  </span>
                  <button
                    type="button"
                    onClick={() => signOut()}
                    className="rounded-lg border border-slate-300 px-3 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-100"
                  >
                    Sign Out
                  </button>
                </div>
              ) : (
                <Link
                  to="/signin"
                  className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                >
                  Sign In
                </Link>
              )}
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">
          <Outlet />
        </main>
        <Scripts />
      </body>
    </html>
  );
}
