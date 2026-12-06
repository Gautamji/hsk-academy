import { createContext, useContext, useEffect, useState } from "react";

export type AppLang = "en" | "bn";

const STORAGE_KEY = "hsk-academy-lang";

const LangContext = createContext<{
  lang: AppLang;
  setLang: (l: AppLang) => void;
}>({
  lang: "en",
  setLang: () => {},
});

export function LangProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<AppLang>("en");

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved === "bn" || saved === "en") setLangState(saved);
    } catch {
      // ignore
    }
  }, []);

  function setLang(l: AppLang) {
    setLangState(l);
    try {
      localStorage.setItem(STORAGE_KEY, l);
    } catch {
      // ignore
    }
  }

  return <LangContext.Provider value={{ lang, setLang }}>{children}</LangContext.Provider>;
}

export function useLang() {
  return useContext(LangContext);
}

export const COPY = {
  en: {
    navLessons: "Lessons",
    navFlashcards: "Flashcards",
    navLive: "Live Classes",
    navPlans: "Plans",
    navTeacher: "Teacher",
    navAdmin: "Admin",
    signIn: "Sign In",
    signOut: "Sign Out",
    heroBadge: "HSK 1 & 2 · 30 Interactive Lessons",
    heroTitle: "Speak, Read & Write Mandarin with Confidence",
    heroSubtitle:
      "Bite-sized Chinese lessons, finger-tracing character practice, real-life dialogues, and smart flashcards—guided step by step from your very first greeting.",
    tryLesson1: "Try Lesson 1 Free →",
    browseLessons: "Browse All 30 Lessons",
    hearMandarin: "🔊 Hear Mandarin",
    helloSample: "Hello!",
    tipSample: "Tip: Use 您好 (nín hǎo) when greeting teachers or elders politely.",
    pillarsTitle: "Everything You Need to Master HSK 1 & 2",
    pillarsSubtitle: "Designed so beginners always know what to do next—whether studying solo or with a teacher.",
    ctaTitle: "Ready to Start Your Chinese Journey?",
    ctaSubtitle: "Create a free account to save your progress across devices, or jump straight into Lesson 1 right now.",
    ctaButton: "Create Free Account",
    ctaPlans: "View Plans & School Access",
    flashTitle: "Built-In Spaced Repetition Flashcards",
    flashSubtitle: "All 544 HSK 1 & 2 words right in your browser—with English & Bengali-friendly study.",
    showAnswer: "Show Answer",
    listen: "🔊 Listen",
    again: "Again",
    hard: "Hard",
    good: "Good",
    easy: "Easy",
    liveTitle: "Live Webinars, Group Tuitions & 1-on-1 Coaching",
    liveSubtitle:
      "Learn live with an instructor—join interactive webinars, small-group practice, or book private 1-on-1 time.",
  },
  bn: {
    navLessons: "পাঠসমূহ",
    navFlashcards: "ফ্ল্যাশকার্ড",
    navLive: "লাইভ ক্লাস",
    navPlans: "প্ল্যান",
    navTeacher: "শিক্ষক",
    navAdmin: "অ্যাডমিন",
    signIn: "সাইন ইন",
    signOut: "সাইন আউট",
    heroBadge: "HSK ১ ও ২ · ৩০টি ইন্টারঅ্যাক্টিভ পাঠ",
    heroTitle: "আত্মবিশ্বাসের সাথে চাইনিজ (ম্যান্ডারিন) বলুন, পড়ুন ও লিখুন",
    heroSubtitle:
      "ছোট ছোট সহজ পাঠ, আঙুল দিয়ে অক্ষর লেখার অনুশীলন, বাস্তব কথোপকথন এবং স্মার্ট ফ্ল্যাশকার্ড—একদম শুরু থেকে ধাপে ধাপে শিখুন।",
    tryLesson1: "পাঠ ১ ফ্রি শুরু করুন →",
    browseLessons: "সব ৩০টি পাঠ দেখুন",
    hearMandarin: "🔊 উচ্চারণ শুনুন",
    helloSample: "নমস্কার / হ্যালো!",
    tipSample: "টিপস: শিক্ষক বা বড়দের সম্মান জানিয়ে অভিবাদন করতে 您好 (nín hǎo) ব্যবহার করুন।",
    pillarsTitle: "HSK ১ ও ২ শেখার সম্পূর্ণ সমাধান",
    pillarsSubtitle: "নিজে শিখুন বা শিক্ষকের সাথে—নতুন শিক্ষার্থীদের জন্য প্রতিটি ধাপ সহজ ও পরিষ্কার।",
    ctaTitle: "চাইনিজ শেখা শুরু করতে প্রস্তুত?",
    ctaSubtitle: "আপনার অগ্রগতি সেভ করতে ফ্রি অ্যাকাউন্ট খুলুন, অথবা এখনই পাঠ ১ শুরু করুন।",
    ctaButton: "ফ্রি অ্যাকাউন্ট খুলুন",
    ctaPlans: "প্ল্যান ও ক্লাস অ্যাক্সেস দেখুন",
    flashTitle: "স্মার্ট ফ্ল্যাশকার্ড রিভিউ",
    flashSubtitle: "সব ৫৪৪টি HSK ১ ও ২ শব্দ ব্রাউজারেই অনুশীলন করুন।",
    showAnswer: "উত্তর দেখুন",
    listen: "🔊 শুনুন",
    again: "আবার",
    hard: "কঠিন",
    good: "ভালো",
    easy: "সহজ",
    liveTitle: "লাইভ ওয়েবিনার, গ্রুপ টিউশন ও ১-অন-১ কোচিং",
    liveSubtitle:
      "শিক্ষকের সাথে সরাসরি শিখুন—লাইভ ওয়েবিনার, গ্রুপ প্র্যাকটিস অথবা ব্যক্তিগত ১-অন-১ সেশন বুক করুন।",
  },
} as const;
