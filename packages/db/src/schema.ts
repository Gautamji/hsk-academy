import { integer, real, sqliteTable, text, uniqueIndex } from "drizzle-orm/sqlite-core";

// ---------------------------------------------------------------------------
// Better Auth Core Tables (SQLite / Cloudflare D1)
// ---------------------------------------------------------------------------

export const user = sqliteTable("user", {
  id: text("id").primaryKey(),
  name: text("name").notNull(),
  email: text("email").notNull().unique(),
  emailVerified: integer("email_verified", { mode: "boolean" }).notNull().default(false),
  image: text("image"),
  role: text("role", { enum: ["student", "teacher", "admin"] }).notNull().default("student"),
  xp: integer("xp").notNull().default(0),
  streakDays: integer("streak_days").notNull().default(0),
  lastActiveAt: integer("last_active_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const session = sqliteTable("session", {
  id: text("id").primaryKey(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  token: text("token").notNull().unique(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  ipAddress: text("ip_address"),
  userAgent: text("user_agent"),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
});

export const account = sqliteTable("account", {
  id: text("id").primaryKey(),
  accountId: text("account_id").notNull(),
  providerId: text("provider_id").notNull(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  accessToken: text("access_token"),
  refreshToken: text("refresh_token"),
  idToken: text("id_token"),
  accessTokenExpiresAt: integer("access_token_expires_at", { mode: "timestamp" }),
  refreshTokenExpiresAt: integer("refresh_token_expires_at", { mode: "timestamp" }),
  scope: text("scope"),
  password: text("password"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const verification = sqliteTable("verification", {
  id: text("id").primaryKey(),
  identifier: text("identifier").notNull(),
  value: text("value").notNull(),
  expiresAt: integer("expires_at", { mode: "timestamp" }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }),
  updatedAt: integer("updated_at", { mode: "timestamp" }),
});

// ---------------------------------------------------------------------------
// Khan Academy-Style Teacher Dashboard & Classroom Tables
// ---------------------------------------------------------------------------

export const classes = sqliteTable("classes", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  name: text("name").notNull(),
  joinCode: text("join_code").notNull().unique(),
  courseLevel: text("course_level", { enum: ["HSK1", "HSK2", "BOTH"] }).notNull().default("HSK1"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const classMembers = sqliteTable(
  "class_members",
  {
    id: text("id").primaryKey(),
    classId: text("class_id")
      .notNull()
      .references(() => classes.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    joinedAt: integer("joined_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [uniqueIndex("class_student_unique").on(table.classId, table.studentId)]
);

export const assignments = sqliteTable("assignments", {
  id: text("id").primaryKey(),
  classId: text("class_id")
    .notNull()
    .references(() => classes.id, { onDelete: "cascade" }),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  course: text("course", { enum: ["HSK1", "HSK2"] }).notNull(),
  lessonNum: integer("lesson_num").notNull(),
  skillType: text("skill_type", {
    enum: ["full_lesson", "vocab", "grammar", "writing", "quiz", "video"],
  })
    .notNull()
    .default("full_lesson"),
  dueAt: integer("due_at", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ---------------------------------------------------------------------------
// Student Progress, Stroke Practice & Spaced Repetition (FSRS)
// ---------------------------------------------------------------------------

export const lessonProgress = sqliteTable(
  "lesson_progress",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    course: text("course", { enum: ["HSK1", "HSK2"] }).notNull(),
    lessonNum: integer("lesson_num").notNull(),
    vocabDone: integer("vocab_done", { mode: "boolean" }).notNull().default(false),
    dialogueDone: integer("dialogue_done", { mode: "boolean" }).notNull().default(false),
    grammarDone: integer("grammar_done", { mode: "boolean" }).notNull().default(false),
    writingDone: integer("writing_done", { mode: "boolean" }).notNull().default(false),
    videoDone: integer("video_done", { mode: "boolean" }).notNull().default(false),
    quizScore: integer("quiz_score").notNull().default(0), // 0-100
    masteryStatus: text("mastery_status", {
      enum: ["not_started", "practicing", "mastered", "needs_help"],
    })
      .notNull()
      .default("not_started"),
    updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [uniqueIndex("user_lesson_unique").on(table.userId, table.course, table.lessonNum)]
);

export const flashcardReviews = sqliteTable(
  "flashcard_reviews",
  {
    id: text("id").primaryKey(),
    userId: text("user_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    cardKey: text("card_key").notNull(), // e.g. "HSK1:L01:你好"
    stability: real("stability").notNull().default(1.0),
    difficulty: real("difficulty").notNull().default(5.0),
    reps: integer("reps").notNull().default(0),
    lapses: integer("lapses").notNull().default(0),
    dueAt: integer("due_at", { mode: "timestamp" }).notNull(),
    lastReviewedAt: integer("last_reviewed_at", { mode: "timestamp" }),
  },
  (table) => [uniqueIndex("user_card_unique").on(table.userId, table.cardKey)]
);

// ---------------------------------------------------------------------------
// Cloudflare R2 Video Lessons Metadata
// ---------------------------------------------------------------------------

export const videoLessons = sqliteTable("video_lessons", {
  id: text("id").primaryKey(),
  course: text("course", { enum: ["HSK1", "HSK2"] }).notNull(),
  lessonNum: integer("lesson_num").notNull(),
  title: text("title").notNull(),
  r2ObjectKey: text("r2_object_key"), // e.g. "videos/hsk1/lesson-01.mp4"
  externalUrl: text("external_url"), // optional YouTube/Vimeo fallback
  durationSec: integer("duration_sec").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});
