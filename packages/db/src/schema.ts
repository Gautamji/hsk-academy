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
  role: text("role", { enum: ["student", "teacher", "admin", "super_admin"] }).notNull().default("student"),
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
  courseLevel: text("course_level", { enum: ["HSK1", "HSK2", "HSK3", "HSK4", "BOTH"] }).notNull().default("HSK1"),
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
  course: text("course", { enum: ["HSK1", "HSK2", "HSK3", "HSK4"] }).notNull(),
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
    course: text("course", { enum: ["HSK1", "HSK2", "HSK3", "HSK4"] }).notNull(),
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
// Cloudflare R2 & YouTube MOOC Video Lessons + Guided Instructions
// ---------------------------------------------------------------------------

export const videoLessons = sqliteTable("video_lessons", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id").references(() => user.id, { onDelete: "set null" }),
  course: text("course", { enum: ["HSK1", "HSK2", "HSK3", "HSK4"] }).notNull(),
  lessonNum: integer("lesson_num").notNull(),
  title: text("title").notNull(),
  instructions: text("instructions"), // Coursera-style guided instructions
  r2ObjectKey: text("r2_object_key"), // e.g. "videos/hsk1/lesson-01.mp4"
  externalUrl: text("external_url"), // YouTube / Vimeo link
  durationSec: integer("duration_sec").notNull().default(0),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ---------------------------------------------------------------------------
// Live Webinars, Group Tuitions & Premium 1-on-1 Coaching
// ---------------------------------------------------------------------------

export const liveSessions = sqliteTable("live_sessions", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  title: text("title").notNull(),
  sessionType: text("session_type", { enum: ["webinar", "group_tuition", "one_on_one"] }).notNull(),
  description: text("description"),
  scheduledAt: integer("scheduled_at", { mode: "timestamp" }).notNull(),
  durationMin: integer("duration_min").notNull().default(60),
  priceInPaise: integer("price_in_paise").notNull().default(0),
  maxSeats: integer("max_seats").notNull().default(30),
  meetingUrl: text("meeting_url"),
  prerecordedUrl: text("prerecorded_url"), // YouTube or R2 URL for prerecorded webinars
  includesSoftware: integer("includes_software", { mode: "boolean" }).notNull().default(true),
  status: text("status", { enum: ["open", "full", "completed", "cancelled"] })
    .notNull()
    .default("open"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

// ---------------------------------------------------------------------------
// Custom Teacher-Created MOOCs & Modules + Student Assessments
// ---------------------------------------------------------------------------

export const moocs = sqliteTable("moocs", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  slug: text("slug").notNull().unique(),
  title: text("title").notNull(),
  subtitle: text("subtitle"),
  level: text("level").notNull().default("Beginner"),
  isPublished: integer("is_published", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const moocModules = sqliteTable("mooc_modules", {
  id: text("id").primaryKey(),
  moocId: text("mooc_id")
    .notNull()
    .references(() => moocs.id, { onDelete: "cascade" }),
  orderIndex: integer("order_index").notNull().default(1),
  title: text("title").notNull(),
  instructions: text("instructions"),
  externalUrl: text("external_url"),
  r2ObjectKey: text("r2_object_key"),
  isFreePreview: integer("is_free_preview", { mode: "boolean" }).notNull().default(false),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const assessmentAttempts = sqliteTable("assessment_attempts", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  moocSlug: text("mooc_slug").notNull().default("placement"),
  scorePercent: integer("score_percent").notNull(),
  totalQuestions: integer("total_questions").notNull(),
  correctAnswers: integer("correct_answers").notNull(),
  recommendedLevel: text("recommended_level").notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const coupons = sqliteTable("coupons", {
  id: text("id").primaryKey(),
  teacherId: text("teacher_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  code: text("code").notNull().unique(),
  discountPercent: integer("discount_percent").notNull().default(20),
  usesCount: integer("uses_count").notNull().default(0),
  isActive: integer("is_active", { mode: "boolean" }).notNull().default(true),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});

export const sessionBookings = sqliteTable(
  "session_bookings",
  {
    id: text("id").primaryKey(),
    sessionId: text("session_id")
      .notNull()
      .references(() => liveSessions.id, { onDelete: "cascade" }),
    studentId: text("student_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    razorpayPaymentId: text("razorpay_payment_id"),
    status: text("status", { enum: ["confirmed", "pending_payment", "cancelled"] })
      .notNull()
      .default("confirmed"),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [uniqueIndex("session_student_unique").on(table.sessionId, table.studentId)]
);

// ---------------------------------------------------------------------------
// Multi-Teacher Onboarding, Razorpay Subscriptions & Teacher Access Grants
// ---------------------------------------------------------------------------

export const teacherInvites = sqliteTable("teacher_invites", {
  id: text("id").primaryKey(),
  code: text("code").notNull().unique(),
  createdByUserId: text("created_by_user_id").references(() => user.id, { onDelete: "set null" }),
  claimedByUserId: text("claimed_by_user_id").references(() => user.id, { onDelete: "set null" }),
  maxStudentSeats: integer("max_student_seats").notNull().default(50),
  status: text("status", { enum: ["open", "claimed", "revoked"] }).notNull().default("open"),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  claimedAt: integer("claimed_at", { mode: "timestamp" }),
});

export const subscriptions = sqliteTable("subscriptions", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  razorpaySubscriptionId: text("razorpay_subscription_id").notNull().unique(),
  razorpayCustomerId: text("razorpay_customer_id"),
  planId: text("plan_id").notNull(),
  planTier: text("plan_tier", { enum: ["student_monthly", "student_yearly", "teacher_pro"] }).notNull(),
  status: text("status", {
    enum: ["created", "authenticated", "active", "pending", "halted", "cancelled", "completed"],
  })
    .notNull()
    .default("created"),
  currentPeriodEnd: integer("current_period_end", { mode: "timestamp" }),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  updatedAt: integer("updated_at", { mode: "timestamp" }).notNull(),
});

export const studentAccessGrants = sqliteTable(
  "student_access_grants",
  {
    id: text("id").primaryKey(),
    teacherId: text("teacher_id")
      .notNull()
      .references(() => user.id, { onDelete: "cascade" }),
    studentEmail: text("student_email").notNull(),
    studentId: text("student_id").references(() => user.id, { onDelete: "set null" }),
    classId: text("class_id").references(() => classes.id, { onDelete: "set null" }),
    courseScope: text("course_scope", { enum: ["HSK1", "HSK2", "HSK3", "HSK4", "ALL"] }).notNull().default("ALL"),
    status: text("status", { enum: ["active", "revoked"] }).notNull().default("active"),
    note: text("note"),
    expiresAt: integer("expires_at", { mode: "timestamp" }),
    createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
  },
  (table) => [uniqueIndex("teacher_student_email_unique").on(table.teacherId, table.studentEmail)]
);

export const payments = sqliteTable("payments", {
  id: text("id").primaryKey(),
  userId: text("user_id")
    .notNull()
    .references(() => user.id, { onDelete: "cascade" }),
  razorpayPaymentId: text("razorpay_payment_id").notNull().unique(),
  razorpayOrderId: text("razorpay_order_id"),
  razorpaySubscriptionId: text("razorpay_subscription_id"),
  amountInPaise: integer("amount_in_paise").notNull(),
  currency: text("currency").notNull().default("INR"),
  status: text("status", { enum: ["authorized", "captured", "failed", "refunded"] }).notNull(),
  createdAt: integer("created_at", { mode: "timestamp" }).notNull(),
});
