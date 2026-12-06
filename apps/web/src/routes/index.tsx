import { Link, createFileRoute } from "@tanstack/react-router";
import { COPY, useLang } from "../lib/i18n";

export const Route = createFileRoute("/")({
  component: LandingPage,
});

function speakSample() {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance("你好！欢迎学习中文。");
  u.lang = "zh-CN";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

function LandingPage() {
  const { lang } = useLang();
  const t = COPY[lang];

  const pillars =
    lang === "bn"
      ? [
          {
            icon: "🔊",
            title: "স্বাভাবিকভাবে শুনুন ও বলুন",
            desc: "প্রতিটি শব্দ ও সংলাপের সাথে সঠিক ম্যান্ডারিন অডিও, পিনয়িন এবং অর্থ দেওয়া আছে।",
          },
          {
            icon: "✍️",
            title: "আঙুল দিয়ে অক্ষর লেখা",
            desc: "সঠিক স্ট্রোক-অর্ডার দেখে আপনার ফোন বা মাউস দিয়ে চাইনিজ অক্ষর লেখা অনুশীলন করুন।",
          },
          {
            icon: "🧠",
            title: "স্মার্ট ফ্ল্যাশকার্ড",
            desc: "আলাদা কোনো অ্যাপ ছাড়াই ব্রাউজারে ৫৪৪টি HSK শব্দ নিয়মিত রিভিশন দিন।",
          },
          {
            icon: "🎓",
            title: "লাইভ ক্লাস ও শিক্ষকের গাইড",
            desc: "ওয়েবিনার, গ্রুপ টিউশন এবং ১-অন-১ সেশনের মাধ্যমে সরাসরি শিক্ষকের সাথে শিখুন।",
          },
        ]
      : [
          {
            icon: "🔊",
            title: "Speak & Listen Naturally",
            desc: "Every word and dialogue line comes with instant Mandarin audio, tone-marked Pinyin, and English translations.",
          },
          {
            icon: "✍️",
            title: "Follow-the-Stroke Writing",
            desc: "Trace Chinese characters stroke by stroke with your finger or mouse, with real-time order feedback.",
          },
          {
            icon: "🧠",
            title: "Smart Flashcards Built In",
            desc: "Review all 544 HSK 1 & 2 words right in your browser with spaced repetition—no extra apps needed.",
          },
          {
            icon: "🎓",
            title: "Classrooms & Teacher Tools",
            desc: "Teachers can track student mastery across every lesson, assign homework, and grant free student access.",
          },
        ];

  return (
    <div className="space-y-16 pb-8">
      {/* Hero Section */}
      <section className="grid items-center gap-8 rounded-3xl bg-gradient-to-br from-red-600 via-rose-600 to-orange-500 p-8 text-white shadow-lg md:grid-cols-12 md:p-12">
        <div className="space-y-5 md:col-span-7">
          <span className="inline-block rounded-full bg-white/20 px-3.5 py-1 text-xs font-bold uppercase tracking-wider">
            {t.heroBadge}
          </span>
          <h1 className="text-3xl font-extrabold leading-tight sm:text-5xl">{t.heroTitle}</h1>
          <p className="max-w-xl text-base text-red-50 sm:text-lg">{t.heroSubtitle}</p>
          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              to="/lesson/$course/$num"
              params={{ course: "HSK1", num: "1" }}
              className="rounded-xl bg-white px-6 py-3 text-sm font-bold text-red-700 shadow-sm transition hover:bg-red-50"
            >
              {t.tryLesson1}
            </Link>
            <Link
              to="/learn"
              className="rounded-xl border border-white/40 bg-white/10 px-6 py-3 text-sm font-semibold text-white transition hover:bg-white/20"
            >
              {t.browseLessons}
            </Link>
          </div>
        </div>

        {/* Interactive Preview Card */}
        <div className="md:col-span-5">
          <div className="rounded-2xl bg-white p-6 text-slate-900 shadow-xl">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-400">
              <span>HSK 1 · LESSON 01</span>
              <button
                type="button"
                onClick={speakSample}
                className="rounded-full bg-red-50 px-3 py-1 text-red-700 hover:bg-red-100"
              >
                {t.hearMandarin}
              </button>
            </div>
            <div className="my-6 text-center">
              <div className="text-5xl font-extrabold text-red-700">你好！</div>
              <div className="mt-2 text-lg font-semibold text-blue-600">nǐ hǎo!</div>
              <div className="mt-1 text-sm text-slate-600">{t.helloSample}</div>
            </div>
            <div className="rounded-xl bg-slate-50 p-3 text-xs text-slate-600">{t.tipSample}</div>
          </div>
        </div>
      </section>

      {/* 4 Feature Pillars */}
      <section className="space-y-6">
        <div className="text-center">
          <h2 className="text-2xl font-bold text-slate-900 sm:text-3xl">{t.pillarsTitle}</h2>
          <p className="mt-2 text-sm text-slate-600">{t.pillarsSubtitle}</p>
        </div>

        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {pillars.map((p) => (
            <div key={p.title} className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
              <div className="text-3xl">{p.icon}</div>
              <h3 className="mt-3 text-base font-bold text-slate-900">{p.title}</h3>
              <p className="mt-1.5 text-sm text-slate-600">{p.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* Curriculum Overview */}
      <section className="grid gap-6 md:grid-cols-2">
        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <span className="rounded-md bg-red-50 px-2.5 py-1 text-xs font-bold text-red-700">LEVEL 1</span>
          <h3 className="mt-3 text-xl font-bold text-slate-900">HSK 1 — Foundations</h3>
          <p className="mt-2 text-sm text-slate-600">
            15 structured lessons covering 330 essential words, basic sentence order, numbers, time, family, and
            everyday polite expressions.
          </p>
          <Link to="/learn" className="mt-4 inline-block text-sm font-bold text-red-600 hover:underline">
            Explore HSK 1 →
          </Link>
        </div>

        <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
          <span className="rounded-md bg-amber-50 px-2.5 py-1 text-xs font-bold text-amber-800">LEVEL 2</span>
          <h3 className="mt-3 text-xl font-bold text-slate-900">HSK 2 — Everyday Conversations</h3>
          <p className="mt-2 text-sm text-slate-600">
            15 lessons adding 214 words and 45 grammar patterns for travel, dining, shopping, comparisons, and
            telling stories in Mandarin.
          </p>
          <Link to="/learn" className="mt-4 inline-block text-sm font-bold text-red-600 hover:underline">
            Explore HSK 2 →
          </Link>
        </div>
      </section>

      {/* CTA Footer */}
      <section className="rounded-2xl bg-slate-900 p-8 text-center text-white">
        <h2 className="text-2xl font-bold">Ready to Start Your Chinese Journey?</h2>
        <p className="mx-auto mt-2 max-w-xl text-sm text-slate-300">
          Create a free account to save your progress across devices, or jump straight into Lesson 1 right now.
        </p>
        <div className="mt-6 flex flex-wrap justify-center gap-3">
          <Link to="/signin" className="rounded-xl bg-red-600 px-6 py-3 text-sm font-bold text-white hover:bg-red-700">
            Create Free Account
          </Link>
          <Link
            to="/pricing"
            className="rounded-xl border border-slate-700 px-6 py-3 text-sm font-semibold text-slate-200 hover:bg-slate-800"
          >
            View Plans &amp; School Access
          </Link>
        </div>
      </section>
    </div>
  );
}
