import hsk1L01 from "../data/HSK1/lesson_01.json";
import hsk1L02 from "../data/HSK1/lesson_02.json";
import hsk1L03 from "../data/HSK1/lesson_03.json";
import hsk1L04 from "../data/HSK1/lesson_04.json";
import hsk1L05 from "../data/HSK1/lesson_05.json";
import hsk1L06 from "../data/HSK1/lesson_06.json";
import hsk1L07 from "../data/HSK1/lesson_07.json";
import hsk1L08 from "../data/HSK1/lesson_08.json";
import hsk1L09 from "../data/HSK1/lesson_09.json";
import hsk1L10 from "../data/HSK1/lesson_10.json";
import hsk1L11 from "../data/HSK1/lesson_11.json";
import hsk1L12 from "../data/HSK1/lesson_12.json";
import hsk1L13 from "../data/HSK1/lesson_13.json";
import hsk1L14 from "../data/HSK1/lesson_14.json";
import hsk1L15 from "../data/HSK1/lesson_15.json";

import hsk2L01 from "../data/HSK2/lesson_01.json";
import hsk2L02 from "../data/HSK2/lesson_02.json";
import hsk2L03 from "../data/HSK2/lesson_03.json";
import hsk2L04 from "../data/HSK2/lesson_04.json";
import hsk2L05 from "../data/HSK2/lesson_05.json";
import hsk2L06 from "../data/HSK2/lesson_06.json";
import hsk2L07 from "../data/HSK2/lesson_07.json";
import hsk2L08 from "../data/HSK2/lesson_08.json";
import hsk2L09 from "../data/HSK2/lesson_09.json";
import hsk2L10 from "../data/HSK2/lesson_10.json";
import hsk2L11 from "../data/HSK2/lesson_11.json";
import hsk2L12 from "../data/HSK2/lesson_12.json";
import hsk2L13 from "../data/HSK2/lesson_13.json";
import hsk2L14 from "../data/HSK2/lesson_14.json";
import hsk2L15 from "../data/HSK2/lesson_15.json";

export interface VocabItem {
  hanzi: string;
  pinyin: string;
  pos: string;
  english: string;
  bengali?: string;
  proper_noun: boolean;
}

export interface DialogueLine {
  speaker: string;
  hanzi: string;
  pinyin: string;
  english: string;
}

export interface LessonText {
  section: string;
  setting: string;
  lines: DialogueLine[];
}

export interface GrammarPoint {
  title_zh: string;
  title_en: string;
  explanation: string;
  examples: Array<{ hanzi: string; pinyin: string; english: string }>;
}

export interface ExerciseItem {
  num: string;
  question: string;
  answer: string;
  filled_sentence: string;
  note: string;
}

export interface ExerciseSection {
  section: string;
  prompt: string;
  items: ExerciseItem[];
}

export interface LessonData {
  course: "HSK 1" | "HSK 2" | string;
  lesson_num: number;
  title_zh: string;
  title_en: string;
  objectives: Array<{ zh: string; en: string }>;
  vocabulary: VocabItem[];
  texts: LessonText[];
  grammar: GrammarPoint[];
  exercises: ExerciseSection[];
  tips_and_culture: string[];
}

export const HSK1_LESSONS: LessonData[] = [
  hsk1L01, hsk1L02, hsk1L03, hsk1L04, hsk1L05,
  hsk1L06, hsk1L07, hsk1L08, hsk1L09, hsk1L10,
  hsk1L11, hsk1L12, hsk1L13, hsk1L14, hsk1L15,
] as LessonData[];

export const HSK2_LESSONS: LessonData[] = [
  hsk2L01, hsk2L02, hsk2L03, hsk2L04, hsk2L05,
  hsk2L06, hsk2L07, hsk2L08, hsk2L09, hsk2L10,
  hsk2L11, hsk2L12, hsk2L13, hsk2L14, hsk2L15,
] as LessonData[];

export const ALL_LESSONS: LessonData[] = [...HSK1_LESSONS, ...HSK2_LESSONS];

export function getLesson(course: "HSK1" | "HSK2", lessonNum: number): LessonData | undefined {
  const list = course === "HSK1" ? HSK1_LESSONS : HSK2_LESSONS;
  return list.find((l) => l.lesson_num === lessonNum);
}
