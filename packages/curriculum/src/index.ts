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

import hsk3L01 from "../data/HSK3/lesson_01.json";
import hsk3L02 from "../data/HSK3/lesson_02.json";
import hsk3L03 from "../data/HSK3/lesson_03.json";
import hsk3L04 from "../data/HSK3/lesson_04.json";
import hsk3L05 from "../data/HSK3/lesson_05.json";
import hsk3L06 from "../data/HSK3/lesson_06.json";
import hsk3L07 from "../data/HSK3/lesson_07.json";
import hsk3L08 from "../data/HSK3/lesson_08.json";
import hsk3L09 from "../data/HSK3/lesson_09.json";
import hsk3L10 from "../data/HSK3/lesson_10.json";
import hsk3L11 from "../data/HSK3/lesson_11.json";
import hsk3L12 from "../data/HSK3/lesson_12.json";
import hsk3L13 from "../data/HSK3/lesson_13.json";
import hsk3L14 from "../data/HSK3/lesson_14.json";
import hsk3L15 from "../data/HSK3/lesson_15.json";
import hsk3L16 from "../data/HSK3/lesson_16.json";
import hsk3L17 from "../data/HSK3/lesson_17.json";
import hsk3L18 from "../data/HSK3/lesson_18.json";

import hsk4L01 from "../data/HSK4/lesson_01.json";
import hsk4L02 from "../data/HSK4/lesson_02.json";
import hsk4L03 from "../data/HSK4/lesson_03.json";
import hsk4L04 from "../data/HSK4/lesson_04.json";
import hsk4L05 from "../data/HSK4/lesson_05.json";
import hsk4L06 from "../data/HSK4/lesson_06.json";
import hsk4L07 from "../data/HSK4/lesson_07.json";
import hsk4L08 from "../data/HSK4/lesson_08.json";
import hsk4L09 from "../data/HSK4/lesson_09.json";
import hsk4L10 from "../data/HSK4/lesson_10.json";
import hsk4L11 from "../data/HSK4/lesson_11.json";
import hsk4L12 from "../data/HSK4/lesson_12.json";
import hsk4L13 from "../data/HSK4/lesson_13.json";
import hsk4L14 from "../data/HSK4/lesson_14.json";
import hsk4L15 from "../data/HSK4/lesson_15.json";
import hsk4L16 from "../data/HSK4/lesson_16.json";
import hsk4L17 from "../data/HSK4/lesson_17.json";
import hsk4L18 from "../data/HSK4/lesson_18.json";
import hsk4L19 from "../data/HSK4/lesson_19.json";
import hsk4L20 from "../data/HSK4/lesson_20.json";

import hsk1Writing from "../data/HSK1_Writing/writing_guide.json";
import hsk2Writing from "../data/HSK2_Writing/writing_guide.json";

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
  course: "HSK 1" | "HSK 2" | "HSK 3" | "HSK 4A" | "HSK 4B" | string;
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

export const HSK3_LESSONS: LessonData[] = [
  hsk3L01, hsk3L02, hsk3L03, hsk3L04, hsk3L05, hsk3L06,
  hsk3L07, hsk3L08, hsk3L09, hsk3L10, hsk3L11, hsk3L12,
  hsk3L13, hsk3L14, hsk3L15, hsk3L16, hsk3L17, hsk3L18,
] as LessonData[];

export const HSK4_LESSONS: LessonData[] = [
  hsk4L01, hsk4L02, hsk4L03, hsk4L04, hsk4L05,
  hsk4L06, hsk4L07, hsk4L08, hsk4L09, hsk4L10,
  hsk4L11, hsk4L12, hsk4L13, hsk4L14, hsk4L15,
  hsk4L16, hsk4L17, hsk4L18, hsk4L19, hsk4L20,
] as LessonData[];

export const ALL_LESSONS: LessonData[] = [
  ...HSK1_LESSONS,
  ...HSK2_LESSONS,
  ...HSK3_LESSONS,
  ...HSK4_LESSONS,
];

export const WRITING_GUIDES = {
  HSK1: hsk1Writing,
  HSK2: hsk2Writing,
};

export type CourseCode = "HSK1" | "HSK2" | "HSK3" | "HSK4";

export function getLesson(course: CourseCode, lessonNum: number): LessonData | undefined {
  const map: Record<CourseCode, LessonData[]> = {
    HSK1: HSK1_LESSONS,
    HSK2: HSK2_LESSONS,
    HSK3: HSK3_LESSONS,
    HSK4: HSK4_LESSONS,
  };
  return map[course]?.find((l) => l.lesson_num === lessonNum);
}
