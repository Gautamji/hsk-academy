import { useEffect } from "react";
import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import { signOut, useSession } from "@hsk/auth/client";
import { COPY, LangProvider, useLang } from "../lib/i18n";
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

function RootShell() {
  const { data: session } = useSession();
  const { lang, setLang } = useLang();
  const t = COPY[lang];
  const role = String((session?.user as Record<string, unknown> | undefined)?.role ?? "student");
  const isTeacherOrAbove = role === "teacher" || role === "admin" || role === "super_admin";
  const isAdminOrAbove = role === "admin" || role === "super_admin";

  useEffect(() => {
    if ("serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);

  return (
    <html lang={lang === "bn" ? "bn" : "en"}>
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
            <nav className="flex flex-wrap items-center gap-3 text-sm font-medium sm:gap-4">
              <Link to="/learn" className="text-slate-700 hover:text-red-600">
                {t.navLessons}
              </Link>
              <Link to="/assessment" className="text-slate-700 hover:text-red-600">
                Assessment
              </Link>
              <Link to="/mock-exam" className="text-slate-700 hover:text-red-600">
                Mock Exam
              </Link>
              <Link to="/flashcards" className="text-slate-700 hover:text-red-600">
                {t.navFlashcards}
              </Link>
              <Link to="/sessions" className="text-slate-700 hover:text-red-600">
                {t.navLive}
              </Link>
              <Link to="/pricing" className="text-slate-700 hover:text-red-600">
                {t.navPlans}
              </Link>
              {isTeacherOrAbove && (
                <Link to="/teacher" className="text-slate-700 hover:text-red-600">
                  {t.navTeacher}
                </Link>
              )}
              {isAdminOrAbove && (
                <Link to="/admin" className="text-slate-700 hover:text-red-600">
                  {t.navAdmin}
                </Link>
              )}

              {/* EN / বাংলা Toggle */}
              <button
                type="button"
                onClick={() => setLang(lang === "en" ? "bn" : "en")}
                className="rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-bold text-slate-700 hover:bg-slate-100"
                title="Switch interface language (English / বাংলা)"
              >
                {lang === "en" ? "বাংলা" : "EN"}
              </button>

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
                    {t.signOut}
                  </button>
                </div>
              ) : (
                <Link
                  to="/signin"
                  className="rounded-lg bg-red-600 px-3.5 py-1.5 text-xs font-bold text-white hover:bg-red-700"
                >
                  {t.signIn}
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

function RootLayout() {
  return (
    <LangProvider>
      <RootShell />
    </LangProvider>
  );
}
