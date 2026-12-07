import { useEffect, useMemo, useRef, useState } from "react";
import { createFileRoute } from "@tanstack/react-router";
import HanziWriter from "hanzi-writer";
import { HSK1_LESSONS, HSK2_LESSONS, HSK3_LESSONS, HSK4_LESSONS, type CourseCode, type LessonData, type VocabItem } from "@hsk/curriculum";
import { COPY, useLang } from "../lib/i18n";

export const Route = createFileRoute("/flashcards")({
  component: FlashcardsPage,
});

interface CardEntry {
  key: string;
  course: CourseCode;
  lessonNum: number;
  lessonTitle: string;
  vocab: VocabItem;
  example?: { hanzi: string; pinyin: string; english: string };
}

interface ReviewState {
  dueAt: number;
  intervalDays: number;
  reps: number;
}

const STORAGE_KEY = "hsk-academy-flashcards-v1";

function findExample(hanzi: string, lesson: LessonData) {
  const clean = hanzi.replace(/[（）()]/g, "").trim();
  for (const t of lesson.texts) {
    for (const ln of t.lines) {
      if (clean && ln.hanzi.includes(clean)) {
        return { hanzi: ln.hanzi, pinyin: ln.pinyin, english: ln.english };
      }
    }
  }
  return undefined;
}

function speakZh(text: string) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = 0.9;
  window.speechSynthesis.speak(u);
}

function StrokeOrderWord({ word, replayKey }: { word: string; replayKey: number }) {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const chars = useMemo(() => Array.from(word).filter((ch) => /[\u4e00-\u9fff]/.test(ch)), [word]);

  useEffect(() => {
    const el = containerRef.current;
    if (!el || chars.length === 0) return;
    el.innerHTML = "";
    let cancelled = false;

    const writers: HanziWriter[] = chars.map((ch) => {
      const box = document.createElement("div");
      box.className = "rounded-xl border border-red-100 bg-red-50/40 p-1";
      el.appendChild(box);
      return HanziWriter.create(box, ch, {
        width: chars.length > 3 ? 76 : 96,
        height: chars.length > 3 ? 76 : 96,
        padding: 6,
        showOutline: true,
        strokeAnimationSpeed: 1.3,
        delayBetweenStrokes: 180,
        strokeColor: "#b91c1c",
        outlineColor: "#fecaca",
        radicalColor: "#2563eb",
      });
    });

    async function playSequence() {
      for (const w of writers) {
        if (cancelled) break;
        await new Promise<void>((resolve) => {
          w.animateCharacter({ onComplete: () => resolve() });
        });
      }
    }
    void playSequence();

    return () => {
      cancelled = true;
    };
  }, [chars, replayKey]);

  if (chars.length === 0) {
    return <div className="text-5xl font-bold text-red-700">{word}</div>;
  }

  return <div ref={containerRef} className="flex flex-wrap items-center justify-center gap-3" />;
}

function FlashcardsPage() {
  const { lang } = useLang();
  const t = COPY[lang];
  const [courseFilter, setCourseFilter] = useState<"ALL" | CourseCode>("HSK1");
  const [lessonFilter, setLessonFilter] = useState<number>(0); // 0 = all lessons
  const [mode, setMode] = useState<"recognition" | "recall">("recognition");
  const [strokeOrderOn, setStrokeOrderOn] = useState(true);
  const [replayKey, setReplayKey] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const [reviews, setReviews] = useState<Record<string, ReviewState>>({});
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) setReviews(JSON.parse(raw));
    } catch {
      // ignore storage errors
    }
  }, []);

  const allCards = useMemo<CardEntry[]>(() => {
    const out: CardEntry[] = [];
    const buildFrom = (course: CourseCode, list: LessonData[]) => {
      for (const l of list) {
        for (const v of l.vocabulary) {
          out.push({
            key: `${course}:L${l.lesson_num}:${v.hanzi}`,
            course,
            lessonNum: l.lesson_num,
            lessonTitle: l.title_zh,
            vocab: v,
            example: findExample(v.hanzi, l),
          });
        }
      }
    };
    buildFrom("HSK1", HSK1_LESSONS);
    buildFrom("HSK2", HSK2_LESSONS);
    buildFrom("HSK3", HSK3_LESSONS);
    buildFrom("HSK4", HSK4_LESSONS);
    return out;
  }, []);

  const filteredCards = useMemo(() => {
    return allCards.filter((c) => {
      if (courseFilter !== "ALL" && c.course !== courseFilter) return false;
      if (lessonFilter !== 0 && c.lessonNum !== lessonFilter) return false;
      return true;
    });
  }, [allCards, courseFilter, lessonFilter]);

  const dueCards = useMemo(() => {
    return filteredCards.filter((c) => {
      const r = reviews[c.key];
      return !r || r.dueAt <= now;
    });
  }, [filteredCards, reviews, now]);

  const currentCard = dueCards[0] ?? null;

  function rateCard(rating: "again" | "hard" | "good" | "easy") {
    if (!currentCard) return;
    const prev = reviews[currentCard.key] ?? { dueAt: 0, intervalDays: 0, reps: 0 };
    const nextInterval =
      rating === "again"
        ? 0
        : rating === "hard"
          ? Math.max(1, prev.intervalDays || 1)
          : rating === "good"
            ? Math.max(3, Math.round((prev.intervalDays || 1) * 2.2))
            : Math.max(7, Math.round((prev.intervalDays || 2) * 3));

    const delayMs = rating === "again" ? 30 * 1000 : nextInterval * 24 * 60 * 60 * 1000;
    const updated: Record<string, ReviewState> = {
      ...reviews,
      [currentCard.key]: {
        dueAt: Date.now() + delayMs,
        intervalDays: nextInterval,
        reps: prev.reps + 1,
      },
    };
    setReviews(updated);
    setFlipped(false);
    setNow(Date.now());
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    } catch {
      // ignore
    }
  }

  const reviewedCount = filteredCards.length - dueCards.length;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{t.flashTitle}</h1>
          <p className="text-sm text-slate-600">{t.flashSubtitle}</p>
        </div>
        <div className="rounded-xl bg-white px-4 py-2 text-xs font-semibold text-slate-700 shadow-xs border border-slate-200">
          Due: <span className="text-red-600">{dueCards.length}</span> · Mastered/Done:{" "}
          <span className="text-emerald-600">{reviewedCount}</span>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-3 rounded-xl border border-slate-200 bg-white p-4">
        <select
          value={courseFilter}
          onChange={(e) => {
            setCourseFilter(e.target.value as "ALL" | CourseCode);
            setFlipped(false);
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
        >
          <option value="HSK1">HSK 1 (330 words)</option>
          <option value="HSK2">HSK 2 (214 words)</option>
          <option value="HSK3">HSK 3 (491 words)</option>
          <option value="HSK4">HSK 4 (836 words)</option>
          <option value="ALL">All HSK 1–4 (1,871 words)</option>
        </select>

        <select
          value={lessonFilter}
          onChange={(e) => {
            setLessonFilter(Number(e.target.value));
            setFlipped(false);
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium"
        >
          <option value={0}>All Lessons (1–20)</option>
          {Array.from({ length: 20 }, (_, i) => i + 1).map((n) => (
            <option key={n} value={n}>
              Lesson {String(n).padStart(2, "0")}
            </option>
          ))}
        </select>

        <button
          type="button"
          onClick={() => {
            setMode((m) => (m === "recognition" ? "recall" : "recognition"));
            setFlipped(false);
          }}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
        >
          Mode: {mode === "recognition" ? "Hanzi → Meaning" : "Meaning → Hanzi"}
        </button>

        <button
          type="button"
          onClick={() => setStrokeOrderOn((v) => !v)}
          className={`ml-auto rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
            strokeOrderOn
              ? "border-red-300 bg-red-50 text-red-700"
              : "border-slate-300 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          ✍️ Stroke Order: {strokeOrderOn ? "ON" : "OFF"}
        </button>
      </div>

      {/* Flashcard Stage */}
      {!currentCard ? (
        <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
          <div className="text-2xl font-bold text-emerald-800">All caught up! 🎉</div>
          <p className="mt-2 text-sm text-emerald-700">
            You&apos;ve reviewed every due card in this selection.
          </p>
          <button
            type="button"
            onClick={() => {
              localStorage.removeItem(STORAGE_KEY);
              setReviews({});
              setNow(Date.now());
            }}
            className="mt-4 rounded-lg bg-emerald-700 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-800"
          >
            Reset Progress &amp; Study Again
          </button>
        </div>
      ) : (
        <div className="rounded-2xl border border-slate-200 bg-white p-8 text-center shadow-sm">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>
              {currentCard.course} · Lesson {String(currentCard.lessonNum).padStart(2, "0")} (
              {currentCard.lessonTitle})
            </span>
            <button
              type="button"
              onClick={() => speakZh(currentCard.vocab.hanzi)}
              className="rounded-full bg-red-50 px-3 py-1 font-semibold text-red-700 hover:bg-red-100"
            >
              {t.listen}
            </button>
          </div>

          <div className="my-8 min-h-[140px] flex flex-col items-center justify-center">
            {mode === "recognition" ? (
              <>
                {strokeOrderOn ? (
                  <div className="flex flex-col items-center gap-2">
                    <StrokeOrderWord word={currentCard.vocab.hanzi} replayKey={replayKey} />
                    <button
                      type="button"
                      onClick={() => setReplayKey((k) => k + 1)}
                      className="text-xs font-semibold text-slate-500 hover:text-red-600"
                    >
                      ↻ Replay Strokes
                    </button>
                  </div>
                ) : (
                  <div className="text-5xl font-bold text-red-700">{currentCard.vocab.hanzi}</div>
                )}
                {currentCard.vocab.pos && (
                  <span className="mt-3 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                    {currentCard.vocab.pos}
                  </span>
                )}
              </>
            ) : (
              <>
                <div className="text-2xl font-bold text-slate-900">
                  {lang === "bn" && currentCard.vocab.bengali
                    ? currentCard.vocab.bengali
                    : currentCard.vocab.english}
                </div>
                {lang === "bn" && currentCard.vocab.bengali && (
                  <div className="mt-1 text-sm text-slate-500">{currentCard.vocab.english}</div>
                )}
                {currentCard.vocab.pos && (
                  <span className="mt-3 rounded-full bg-slate-100 px-2.5 py-0.5 text-xs text-slate-600">
                    {currentCard.vocab.pos}
                  </span>
                )}
              </>
            )}

            {flipped && (
              <div className="mt-6 w-full border-t border-slate-100 pt-5">
                {mode === "recognition" ? (
                  <>
                    <div className="text-2xl font-semibold text-blue-600">{currentCard.vocab.pinyin}</div>
                    {lang === "bn" && currentCard.vocab.bengali ? (
                      <>
                        <div className="mt-1 text-xl font-bold text-slate-900">{currentCard.vocab.bengali}</div>
                        <div className="mt-0.5 text-sm text-slate-500">{currentCard.vocab.english}</div>
                      </>
                    ) : (
                      <>
                        <div className="mt-1 text-lg text-slate-800">{currentCard.vocab.english}</div>
                        {currentCard.vocab.bengali && (
                          <div className="mt-0.5 text-sm text-slate-500">{currentCard.vocab.bengali}</div>
                        )}
                      </>
                    )}
                  </>
                ) : (
                  <>
                    {strokeOrderOn ? (
                      <StrokeOrderWord word={currentCard.vocab.hanzi} replayKey={replayKey} />
                    ) : (
                      <div className="text-4xl font-bold text-red-700">{currentCard.vocab.hanzi}</div>
                    )}
                    <div className="mt-2 text-xl font-semibold text-blue-600">{currentCard.vocab.pinyin}</div>
                  </>
                )}

                {currentCard.example && (
                  <div className="mt-4 rounded-xl bg-slate-50 p-3 text-left text-sm">
                    <div className="font-medium text-slate-900">{currentCard.example.hanzi}</div>
                    <div className="text-xs text-blue-600">{currentCard.example.pinyin}</div>
                    <div className="text-xs text-slate-600">{currentCard.example.english}</div>
                  </div>
                )}
              </div>
            )}
          </div>

          {!flipped ? (
            <button
              type="button"
              onClick={() => {
                setFlipped(true);
                speakZh(currentCard.vocab.hanzi);
              }}
              className="w-full rounded-xl bg-slate-900 py-3 text-sm font-semibold text-white hover:bg-slate-800"
            >
              {t.showAnswer}
            </button>
          ) : (
            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={() => rateCard("again")}
                className="rounded-xl bg-rose-100 py-2.5 text-xs font-bold text-rose-800 hover:bg-rose-200"
              >
                {t.again}<div className="font-normal opacity-75">&lt;1m</div>
              </button>
              <button
                type="button"
                onClick={() => rateCard("hard")}
                className="rounded-xl bg-amber-100 py-2.5 text-xs font-bold text-amber-800 hover:bg-amber-200"
              >
                {t.hard}<div className="font-normal opacity-75">1d</div>
              </button>
              <button
                type="button"
                onClick={() => rateCard("good")}
                className="rounded-xl bg-emerald-100 py-2.5 text-xs font-bold text-emerald-800 hover:bg-emerald-200"
              >
                {t.good}<div className="font-normal opacity-75">3d+</div>
              </button>
              <button
                type="button"
                onClick={() => rateCard("easy")}
                className="rounded-xl bg-sky-100 py-2.5 text-xs font-bold text-sky-800 hover:bg-sky-200"
              >
                {t.easy}<div className="font-normal opacity-75">7d+</div>
              </button>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
