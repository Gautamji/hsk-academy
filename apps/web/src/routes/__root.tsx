import { useEffect } from "react";
import { HeadContent, Link, Outlet, Scripts, createRootRoute } from "@tanstack/react-router";
import appCss from "../styles/app.css?url";

export const Route = createRootRoute({
  head: () => ({
    meta: [
      { charSet: "utf-8" },
      { name: "viewport", content: "width=device-width, initial-scale=1" },
      { name: "theme-color", content: "#dc2626" },
      { title: "HSK Academy — Interactive Chinese (HSK 1 & 2)" },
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
              <Link to="/" className="text-slate-700 hover:text-red-600">
                Skill Tree
              </Link>
              <Link to="/flashcards" className="text-slate-700 hover:text-red-600">
                Flashcards
              </Link>
              <Link to="/teacher" className="text-slate-700 hover:text-red-600">
                Teacher Dashboard
              </Link>
              <Link to="/pricing" className="text-slate-700 hover:text-red-600">
                Plans
              </Link>
              <span className="hidden rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800 sm:inline-block">
                HSK 3.0 · PWA
              </span>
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
