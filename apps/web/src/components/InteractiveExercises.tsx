"use client";

import { useMemo, useState } from "react";
import type { LessonData } from "@hsk/curriculum";
import { useLang } from "../lib/i18n";

type QuestionKind = "fill_blank" | "word_order" | "listen_choose" | "match_meaning";

interface InteractiveQuestion {
  id: string;
  kind: QuestionKind;
  prompt: string;
  questionText: string;
  audioText?: string;
  choices: string[];
  answer: string;
  explanation?: string;
}

function speakZh(text: string, rate = 0.9) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return;
  window.speechSynthesis.cancel();
  const u = new SpeechSynthesisUtterance(text);
  u.lang = "zh-CN";
  u.rate = rate;
  window.speechSynthesis.speak(u);
}

function shuffle<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i]!;
    copy[i] = copy[j]!;
    copy[j] = tmp;
  }
  return copy;
}

function buildQuestions(lesson: LessonData, lang: "en" | "bn"): InteractiveQuestion[] {
  const questions: InteractiveQuestion[] = [];
  const vocab = lesson.vocabulary;

  // 1. Tap-to-fill-in-the-blank from extracted textbook exercises
  for (const sec of lesson.exercises) {
    for (const item of sec.items) {
      if (item.question.includes("____") || item.question.includes("（）") || item.question.includes("( )")) {
        const distractors = vocab
          .map((v) => v.hanzi)
          .filter((h) => h && h !== item.answer)
          .slice(0, 3);
        const choices = shuffle(Array.from(new Set([item.answer, ...distractors])));
        questions.push({
          id: `fb-${sec.section}-${item.num}`,
          kind: "fill_blank",
          prompt: "Tap the word that fills the blank",
          questionText: item.question,
          choices,
          answer: item.answer,
          explanation: item.filled_sentence || item.note,
        });
      }
      if (questions.length >= 4) break;
    }
    if (questions.length >= 4) break;
  }

  // 2. Choose words in order (Sentence Builder) from lesson dialogues
  const dialogueLines = lesson.texts.flatMap((t) => t.lines).filter((l) => l.hanzi.length >= 4 && l.hanzi.length <= 18);
  for (const line of dialogueLines.slice(0, 3)) {
    const tokens = Array.from(line.hanzi.replace(/[。！？，、\s]/g, "")).filter(Boolean);
    if (tokens.length >= 3) {
      questions.push({
        id: `wo-${line.hanzi}`,
        kind: "word_order",
        prompt: `Arrange the characters in order: "${line.english}"`,
        questionText: line.pinyin,
        audioText: line.hanzi,
        choices: shuffle(tokens),
        answer: tokens.join(""),
        explanation: `${line.hanzi} — ${line.english}`,
      });
    }
  }

  // 3. Listen & Choose (Audio -> Hanzi)
  for (const v of vocab.slice(0, 3)) {
    const otherChoices = shuffle(vocab.filter((x) => x.hanzi !== v.hanzi))
      .slice(0, 3)
      .map((x) => x.hanzi);
    questions.push({
      id: `lc-${v.hanzi}`,
      kind: "listen_choose",
      prompt: "Listen and choose the matching Chinese word",
      questionText: v.pinyin,
      audioText: v.hanzi,
      choices: shuffle([v.hanzi, ...otherChoices]),
      answer: v.hanzi,
      explanation: `${v.hanzi} (${v.pinyin}) — ${lang === "bn" && v.bengali ? v.bengali : v.english}`,
    });
  }

  // 4. Meaning Match (Hanzi -> English/Bengali)
  for (const v of vocab.slice(3, 6)) {
    const targetMeaning = lang === "bn" && v.bengali ? v.bengali : v.english;
    const otherMeanings = shuffle(vocab.filter((x) => x.hanzi !== v.hanzi))
      .slice(0, 3)
      .map((x) => (lang === "bn" && x.bengali ? x.bengali : x.english));
    questions.push({
      id: `mm-${v.hanzi}`,
      kind: "match_meaning",
      prompt: "Choose the correct meaning",
      questionText: v.hanzi,
      audioText: v.hanzi,
      choices: shuffle([targetMeaning, ...otherMeanings]),
      answer: targetMeaning,
      explanation: `${v.hanzi} (${v.pinyin})`,
    });
  }

  return questions;
}

export function InteractiveExercises({
  lesson,
  onComplete,
}: {
  lesson: LessonData;
  onComplete?: (accuracy: number) => void;
}) {
  const { lang } = useLang();
  const questions = useMemo(() => buildQuestions(lesson, lang), [lesson, lang]);

  const [idx, setIdx] = useState(0);
  const [selectedChoice, setSelectedChoice] = useState<string>("");
  const [orderedTokens, setOrderedTokens] = useState<Array<{ token: string; sourceIdx: number }>>([]);
  const [checked, setChecked] = useState<"idle" | "correct" | "wrong">("idle");
  const [xp, setXp] = useState(0);
  const [correctCount, setCorrectCount] = useState(0);
  const [finished, setFinished] = useState(false);

  if (questions.length === 0) {
    return <p className="text-sm text-slate-500">No interactive exercises available for this lesson yet.</p>;
  }

  if (finished) {
    const accuracy = Math.round((correctCount / questions.length) * 100);
    return (
      <div className="rounded-2xl border border-emerald-200 bg-emerald-50 p-8 text-center">
        <div className="text-4xl">🎉</div>
        <h2 className="mt-3 text-2xl font-extrabold text-emerald-900">Lesson Complete!</h2>
        <p className="mt-2 text-sm text-emerald-800">
          You earned <strong>+{xp} XP</strong> with <strong>{accuracy}% accuracy</strong> ({correctCount}/
          {questions.length}).
        </p>
        <button
          type="button"
          onClick={() => {
            setIdx(0);
            setSelectedChoice("");
            setOrderedTokens([]);
            setChecked("idle");
            setXp(0);
            setCorrectCount(0);
            setFinished(false);
          }}
          className="mt-5 rounded-xl bg-emerald-700 px-6 py-2.5 text-sm font-bold text-white hover:bg-emerald-800"
        >
          Practice Again
        </button>
      </div>
    );
  }

  const q = questions[idx]!;
  const progressPct = Math.round(((idx + (checked !== "idle" ? 1 : 0)) / questions.length) * 100);

  const userAnswer =
    q.kind === "word_order" ? orderedTokens.map((t) => t.token).join("") : selectedChoice;

  function handleCheck() {
    if (!userAnswer) return;
    const isCorrect = userAnswer.trim() === q.answer.trim();
    setChecked(isCorrect ? "correct" : "wrong");
    if (isCorrect) {
      setXp((x) => x + 15);
      setCorrectCount((c) => c + 1);
    }
  }

  function handleNext() {
    if (idx + 1 >= questions.length) {
      const accuracy = Math.round((correctCount / questions.length) * 100);
      onComplete?.(accuracy);
      setFinished(true);
      return;
    }
    setIdx((i) => i + 1);
    setSelectedChoice("");
    setOrderedTokens([]);
    setChecked("idle");
  }

  const kindBadge: Record<QuestionKind, string> = {
    fill_blank: "Fill in the Blank",
    word_order: "Word Order",
    listen_choose: "Listen & Choose",
    match_meaning: "Meaning Match",
  };

  return (
    <div className="mx-auto max-w-2xl space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-xs">
      {/* Progress & XP HUD */}
      <div className="flex items-center gap-4">
        <div className="h-3 flex-1 overflow-hidden rounded-full bg-slate-100">
          <div
            className="h-full rounded-full bg-emerald-500 transition-all"
            style={{ width: `${progressPct}%` }}
          />
        </div>
        <span className="text-xs font-bold text-amber-600">⚡ {xp} XP</span>
        <span className="text-xs font-semibold text-slate-400">
          {idx + 1}/{questions.length}
        </span>
      </div>

      {/* Prompt */}
      <div className="space-y-2">
        <span className="inline-block rounded-full bg-red-50 px-3 py-0.5 text-xs font-bold text-red-700">
          {kindBadge[q.kind]}
        </span>
        <h2 className="text-lg font-bold text-slate-900">{q.prompt}</h2>
      </div>

      {/* Question Stimulus */}
      <div className="rounded-xl bg-slate-50 p-5 text-center">
        {q.kind === "listen_choose" ? (
          <div className="flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => speakZh(q.audioText ?? "", 0.9)}
              className="rounded-xl bg-red-600 px-5 py-3 text-sm font-bold text-white shadow-xs hover:bg-red-700"
            >
              🔊 Play Audio
            </button>
            <button
              type="button"
              onClick={() => speakZh(q.audioText ?? "", 0.65)}
              className="rounded-xl border border-slate-300 bg-white px-4 py-3 text-xs font-semibold text-slate-700 hover:bg-slate-100"
            >
              🐢 Slow
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            <div className="text-xl font-bold text-slate-900">{q.questionText}</div>
            {q.audioText && (
              <button
                type="button"
                onClick={() => speakZh(q.audioText!)}
                className="rounded-full bg-red-50 px-3 py-1 text-xs font-semibold text-red-700 hover:bg-red-100"
              >
                🔊 Listen
              </button>
            )}
          </div>
        )}
      </div>

      {/* Answer Interaction Area */}
      {q.kind === "word_order" ? (
        <div className="space-y-4">
          <div className="flex min-h-[56px] flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-slate-200 p-3">
            {orderedTokens.length === 0 ? (
              <span className="text-xs text-slate-400">Tap characters below in order...</span>
            ) : (
              orderedTokens.map((item, oIdx) => (
                <button
                  key={`${item.sourceIdx}-${oIdx}`}
                  type="button"
                  disabled={checked !== "idle"}
                  onClick={() => setOrderedTokens((prev) => prev.filter((_, i) => i !== oIdx))}
                  className="rounded-xl border border-red-200 bg-red-50 px-3.5 py-2 text-lg font-bold text-red-700"
                >
                  {item.token}
                </button>
              ))
            )}
          </div>
          <div className="flex flex-wrap justify-center gap-2">
            {q.choices.map((tok, sIdx) => {
              const used = orderedTokens.some((t) => t.sourceIdx === sIdx);
              return (
                <button
                  key={sIdx}
                  type="button"
                  disabled={used || checked !== "idle"}
                  onClick={() => setOrderedTokens((prev) => [...prev, { token: tok, sourceIdx: sIdx }])}
                  className={`rounded-xl border px-4 py-2 text-lg font-bold transition ${
                    used
                      ? "border-slate-100 bg-slate-100 text-transparent"
                      : "border-slate-200 bg-white text-slate-900 hover:border-red-300"
                  }`}
                >
                  {tok}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="grid gap-3 sm:grid-cols-2">
          {q.choices.map((choice) => {
            const isSelected = selectedChoice === choice;
            return (
              <button
                key={choice}
                type="button"
                disabled={checked !== "idle"}
                onClick={() => setSelectedChoice(choice)}
                className={`rounded-xl border-2 p-4 text-center text-base font-bold transition ${
                  isSelected
                    ? "border-red-600 bg-red-50 text-red-700"
                    : "border-slate-200 bg-white text-slate-800 hover:border-slate-300"
                }`}
              >
                {choice}
              </button>
            );
          })}
        </div>
      )}

      {/* Feedback & Action Button */}
      {checked !== "idle" && (
        <div
          className={`rounded-xl p-4 text-sm ${
            checked === "correct" ? "bg-emerald-50 text-emerald-900" : "bg-rose-50 text-rose-900"
          }`}
        >
          <div className="font-bold">{checked === "correct" ? "Nice job! +15 XP" : `Correct answer: ${q.answer}`}</div>
          {q.explanation && <div className="mt-1 text-xs opacity-80">{q.explanation}</div>}
        </div>
      )}

      <div className="flex justify-end">
        {checked === "idle" ? (
          <button
            type="button"
            disabled={!userAnswer}
            onClick={handleCheck}
            className="w-full rounded-xl bg-red-600 py-3 text-sm font-bold text-white hover:bg-red-700 disabled:opacity-40"
          >
            Check Answer
          </button>
        ) : (
          <button
            type="button"
            onClick={handleNext}
            className="w-full rounded-xl bg-slate-900 py-3 text-sm font-bold text-white hover:bg-slate-800"
          >
            {idx + 1 >= questions.length ? "Finish Lesson →" : "Continue →"}
          </button>
        )}
      </div>
    </div>
  );
}
