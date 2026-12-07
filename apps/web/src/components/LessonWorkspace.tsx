"use client";

import { useEffect, useRef, useState } from "react";
import HanziWriter from "hanzi-writer";
import type { LessonData } from "@hsk/curriculum";

type Tab = "video" | "vocab" | "dialogue" | "grammar" | "writing" | "quiz";

interface MoocVideo {
  id: string;
  title: string;
  instructions: string | null;
  externalUrl: string | null;
  r2ObjectKey: string | null;
}

function toYouTubeEmbed(url: string): string | null {
  try {
    const u = new URL(url);
    if (u.hostname.includes("youtu.be")) {
      return `https://www.youtube.com/embed/${u.pathname.slice(1)}`;
    }
    if (u.hostname.includes("youtube.com")) {
      const v = u.searchParams.get("v");
      if (v) return `https://www.youtube.com/embed/${v}`;
    }
  } catch {
    return null;
  }
  return null;
}

function speakZh(text: string, rate = 0.9) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(text);
  utter.lang = "zh-CN";
  utter.rate = rate;
  window.speechSynthesis.speak(utter);
}

export function LessonWorkspace({ lesson }: { lesson: LessonData }) {
  const [tab, setTab] = useState<Tab>("vocab");
  const [showPinyin, setShowPinyin] = useState(true);
  const [selectedChar, setSelectedChar] = useState<string>(() => {
    const firstWord = lesson.vocabulary[0]?.hanzi ?? "好";
    return Array.from(firstWord).find((ch) => /[\u4e00-\u9fff]/.test(ch)) ?? "好";
  });
  const [quizAnswers, setQuizAnswers] = useState<Record<string, string>>({});
  const [quizChecked, setQuizChecked] = useState<Record<string, boolean>>({});
  const [videos, setVideos] = useState<MoocVideo[]>([]);
  const writerRef = useRef<HTMLDivElement | null>(null);
  const writerInstanceRef = useRef<HanziWriter | null>(null);

  useEffect(() => {
    const courseKey = lesson.course.replace(/\s+/g, "").toUpperCase();
    const inputJson = encodeURIComponent(JSON.stringify({ course: courseKey, lessonNum: lesson.lesson_num }));
    fetch(`/api/trpc/mooc.getLessonVideos?input=${inputJson}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((json: { result?: { data?: MoocVideo[] } } | null) => {
        if (json?.result?.data) setVideos(json.result.data);
      })
      .catch(() => {});
  }, [lesson.course, lesson.lesson_num]);

  useEffect(() => {
    if (tab !== "writing" || !writerRef.current) return;
    writerRef.current.innerHTML = "";
    const writer = HanziWriter.create(writerRef.current, selectedChar, {
      width: 240,
      height: 240,
      padding: 12,
      showOutline: true,
      strokeAnimationSpeed: 1,
      delayBetweenStrokes: 250,
      strokeColor: "#b91c1c",
      radicalColor: "#2563eb",
    });
    writerInstanceRef.current = writer;
    writer.quiz();
    return () => {
      writerInstanceRef.current = null;
    };
  }, [tab, selectedChar]);

  const uniqueChars = Array.from(
    new Set(
      lesson.vocabulary
        .flatMap((v) => Array.from(v.hanzi))
        .filter((ch) => /[\u4e00-\u9fff]/.test(ch))
    )
  );

  const tabs: Array<{ id: Tab; label: string }> = [
    { id: "vocab", label: `Vocabulary (${lesson.vocabulary.length})` },
    { id: "video", label: `Video & Guide${videos.length > 0 ? ` (${videos.length})` : ""}` },
    { id: "dialogue", label: `Dialogues (${lesson.texts.length})` },
    { id: "grammar", label: `Grammar (${lesson.grammar.length})` },
    { id: "writing", label: "Stroke Practice" },
    { id: "quiz", label: "Exercises" },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5">
        <div>
          <p className="text-xs font-bold uppercase tracking-wide text-red-600">
            {lesson.course} · Lesson {String(lesson.lesson_num).padStart(2, "0")}
          </p>
          <h1 className="text-2xl font-bold text-slate-900">
            {lesson.title_zh} <span className="font-normal text-slate-500">— {lesson.title_en}</span>
          </h1>
        </div>
        <button
          type="button"
          onClick={() => setShowPinyin((v) => !v)}
          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-100"
        >
          {showPinyin ? "Hide Pinyin" : "Show Pinyin"}
        </button>
      </div>

      <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`rounded-lg px-4 py-2 text-sm font-semibold transition ${
              tab === t.id ? "bg-red-600 text-white" : "bg-white text-slate-700 hover:bg-slate-100"
            }`}
          >
            {t.label}
          </button>
        ))}
      </div>

      {tab === "video" && (
        <div className="space-y-6">
          {/* Guided Lesson Objectives */}
          {lesson.objectives.length > 0 && (
            <div className="rounded-xl border border-red-100 bg-red-50/60 p-5">
              <h2 className="text-sm font-bold uppercase tracking-wide text-red-700">Lesson Guide &amp; Objectives</h2>
              <ul className="mt-2 space-y-1.5 text-sm text-slate-800">
                {lesson.objectives.map((o, idx) => (
                  <li key={idx}>
                    <span className="font-medium">{o.zh}</span>
                    {o.en && <span className="block text-xs text-slate-600">{o.en}</span>}
                  </li>
                ))}
              </ul>
            </div>
          )}

          {videos.length === 0 ? (
            <div className="rounded-xl border border-slate-200 bg-white p-8 text-center text-sm text-slate-500">
              No video lecture has been attached to this lesson yet. Teachers can link a YouTube video or upload an MP4
              from the Teacher Dashboard.
            </div>
          ) : (
            videos.map((v) => {
              const ytEmbed = v.externalUrl ? toYouTubeEmbed(v.externalUrl) : null;
              return (
                <div key={v.id} className="space-y-4 rounded-xl border border-slate-200 bg-white p-5">
                  <h3 className="text-lg font-bold text-slate-900">{v.title}</h3>
                  {ytEmbed ? (
                    <div className="aspect-video overflow-hidden rounded-xl bg-black">
                      <iframe
                        src={ytEmbed}
                        title={v.title}
                        className="h-full w-full"
                        allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                        allowFullScreen
                      />
                    </div>
                  ) : v.r2ObjectKey ? (
                    <video
                      controls
                      className="w-full rounded-xl bg-black"
                      src={`/api/media/${v.r2ObjectKey}`}
                    />
                  ) : null}
                  {v.instructions && (
                    <div className="rounded-xl bg-slate-50 p-4 text-sm whitespace-pre-line text-slate-700">
                      <div className="mb-1 text-xs font-bold uppercase text-slate-500">Teacher&apos;s Guided Notes</div>
                      {v.instructions}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {tab === "vocab" && (
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {lesson.vocabulary.map((v, i) => (
            <div key={`${v.hanzi}-${i}`} className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs">
              <div className="flex items-start justify-between">
                <div>
                  <div className="text-2xl font-bold text-red-700">{v.hanzi}</div>
                  {showPinyin && <div className="text-sm font-medium text-blue-600">{v.pinyin}</div>}
                </div>
                <button
                  type="button"
                  onClick={() => speakZh(v.hanzi)}
                  className="rounded-full bg-red-50 px-2.5 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
                >
                  🔊 Listen
                </button>
              </div>
              <div className="mt-2 text-sm font-medium text-slate-800">{v.english}</div>
              {v.bengali && <div className="mt-0.5 text-sm text-slate-600">{v.bengali}</div>}
              {v.pos && <span className="mt-2 inline-block rounded bg-slate-100 px-2 py-0.5 text-xs text-slate-600">{v.pos}</span>}
            </div>
          ))}
        </div>
      )}

      {tab === "dialogue" && (
        <div className="space-y-6">
          {lesson.texts.map((txt, idx) => (
            <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-lg font-bold text-slate-900">{txt.section}</h2>
              {txt.setting && <p className="mt-1 text-sm italic text-slate-500">{txt.setting}</p>}
              <div className="mt-4 space-y-3">
                {txt.lines.map((line, lIdx) => (
                  <div key={lIdx} className="flex items-start justify-between gap-4 rounded-lg bg-slate-50 p-3">
                    <div>
                      {line.speaker && <div className="text-xs font-bold text-red-700">{line.speaker}</div>}
                      <div className="text-lg font-medium text-slate-900">{line.hanzi}</div>
                      {showPinyin && <div className="text-sm text-blue-600">{line.pinyin}</div>}
                      <div className="text-sm text-slate-600">{line.english}</div>
                    </div>
                    <button
                      type="button"
                      onClick={() => speakZh(line.hanzi)}
                      className="shrink-0 rounded-lg border border-slate-200 bg-white px-2.5 py-1 text-xs font-medium hover:bg-slate-100"
                    >
                      🔊
                    </button>
                  </div>
                ))}
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "grammar" && (
        <div className="space-y-4">
          {lesson.grammar.length === 0 ? (
            <p className="text-sm text-slate-500">No formal grammar notes in this introductory lesson.</p>
          ) : (
            lesson.grammar.map((g, idx) => (
              <div key={idx} className="rounded-xl border border-slate-200 bg-white p-5">
                <h2 className="text-lg font-bold text-red-700">
                  {g.title_zh} — <span className="text-slate-800">{g.title_en}</span>
                </h2>
                <p className="mt-2 whitespace-pre-line text-sm text-slate-700">{g.explanation}</p>
                <div className="mt-4 space-y-2">
                  {g.examples.map((ex, eIdx) => (
                    <div key={eIdx} className="rounded-lg bg-slate-50 p-3 text-sm">
                      <div className="font-semibold text-slate-900">{ex.hanzi}</div>
                      {showPinyin && <div className="text-blue-600">{ex.pinyin}</div>}
                      <div className="text-slate-600">{ex.english}</div>
                    </div>
                  ))}
                </div>
              </div>
            ))
          )}
        </div>
      )}

      {tab === "writing" && (
        <div className="grid gap-6 rounded-xl border border-slate-200 bg-white p-6 md:grid-cols-2">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Finger &amp; Mouse Stroke Practice</h2>
            <p className="mt-1 text-sm text-slate-600">
              Select any character from this lesson, then trace each stroke in order on the canvas.
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              {uniqueChars.map((ch) => (
                <button
                  key={ch}
                  type="button"
                  onClick={() => setSelectedChar(ch)}
                  className={`h-10 w-10 rounded-lg border text-lg font-bold ${
                    selectedChar === ch
                      ? "border-red-600 bg-red-50 text-red-700"
                      : "border-slate-200 bg-white text-slate-800 hover:bg-slate-50"
                  }`}
                >
                  {ch}
                </button>
              ))}
            </div>
          </div>
          <div className="flex flex-col items-center justify-center gap-3">
            <div
              ref={writerRef}
              className="rounded-xl border-2 border-dashed border-slate-300 bg-slate-50 p-2 touch-none"
            />
            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => writerInstanceRef.current?.animateCharacter()}
                className="rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-700"
              >
                Watch Demo
              </button>
              <button
                type="button"
                onClick={() => writerInstanceRef.current?.quiz()}
                className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
              >
                Reset Trace Quiz
              </button>
            </div>
          </div>
        </div>
      )}

      {tab === "quiz" && (
        <div className="space-y-6">
          {lesson.exercises.map((ex, sIdx) => (
            <div key={sIdx} className="rounded-xl border border-slate-200 bg-white p-5">
              <h2 className="text-base font-bold text-slate-900">{ex.section}</h2>
              {ex.prompt && <p className="mt-1 text-sm text-slate-600">{ex.prompt}</p>}
              <div className="mt-4 space-y-3">
                {ex.items.map((item, iIdx) => {
                  const key = `${sIdx}-${iIdx}`;
                  const userVal = quizAnswers[key] ?? "";
                  const isChecked = quizChecked[key] ?? false;
                  const isCorrect =
                    userVal.trim().toLowerCase() === item.answer.trim().toLowerCase();
                  return (
                    <div key={key} className="rounded-lg border border-slate-200 p-3">
                      <div className="text-sm font-medium text-slate-800">
                        {item.num}. {item.question}
                      </div>
                      <div className="mt-2 flex flex-wrap items-center gap-2">
                        <input
                          type="text"
                          value={userVal}
                          onChange={(e) =>
                            setQuizAnswers((prev) => ({ ...prev, [key]: e.target.value }))
                          }
                          placeholder="Type your answer..."
                          className="rounded-lg border border-slate-300 px-3 py-1.5 text-sm focus:border-red-500 focus:outline-none"
                        />
                        <button
                          type="button"
                          onClick={() =>
                            setQuizChecked((prev) => ({ ...prev, [key]: true }))
                          }
                          className="rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white hover:bg-red-700"
                        >
                          Check
                        </button>
                      </div>
                      {isChecked && (
                        <div
                          className={`mt-2 rounded-md p-2 text-xs ${
                            isCorrect
                              ? "bg-emerald-50 text-emerald-800"
                              : "bg-amber-50 text-amber-900"
                          }`}
                        >
                          <strong>{isCorrect ? "Correct!" : "Answer Key:"}</strong> {item.answer}
                          {item.filled_sentence && (
                            <div className="mt-1 text-slate-700">
                              Full sentence: {item.filled_sentence}
                            </div>
                          )}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
