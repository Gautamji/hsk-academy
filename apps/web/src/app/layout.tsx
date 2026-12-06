import type { Metadata } from "next";
import Link from "next/link";
import "./globals.css";

export const metadata: Metadata = {
  title: "HSK Academy — Interactive Chinese (HSK 1 & 2)",
  description: "Duolingo-style Chinese learning with stroke tracing, video lessons, and a Khan Academy-style teacher dashboard.",
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900">
        <header className="sticky top-0 z-30 border-b border-slate-200 bg-white/95 backdrop-blur">
          <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3">
            <Link href="/" className="flex items-center gap-2 font-bold text-lg text-red-700">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-red-600 text-white font-bold">
                汉
              </span>
              <span>HSK Academy</span>
            </Link>
            <nav className="flex items-center gap-4 text-sm font-medium">
              <Link href="/" className="text-slate-700 hover:text-red-600">
                Skill Tree
              </Link>
              <Link href="/teacher" className="text-slate-700 hover:text-red-600">
                Teacher Dashboard
              </Link>
              <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-semibold text-amber-800">
                HSK 3.0 (Levels 1–2)
              </span>
            </nav>
          </div>
        </header>
        <main className="mx-auto max-w-6xl px-4 py-8">{children}</main>
      </body>
    </html>
  );
}
