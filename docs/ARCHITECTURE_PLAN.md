# HSK Academy — Architecture & Implementation Plan

## 1. Executive Summary
**HSK Academy** is a Turborepo monorepo designed to turn **New HSK Course 1 & 2** (30 lessons, 544 vocabulary words, 86 grammar points, 926 exercises) into:
1. A **Duolingo-style web app** with interactive quizzes, Mandarin speech audio, video lessons, and finger-tracing character stroke practice (`hanzi-writer`).
2. A **Khan Academy-style Teacher Dashboard** with class codes, homework assignments, due dates, and a student mastery matrix.
3. A future **Expo (React Native) mobile app** sharing the exact same curriculum, tRPC API, and Better Auth session layer.

---

## 2. Database Decision: Cloudflare D1 vs. Convex DB

| Criteria | **Cloudflare D1 + Drizzle ORM (Recommended)** | **Convex DB** |
|---|---|---|
| **Data Model** | Relational SQL (SQLite) — ideal for joins (`classes` → `class_members` → `assignments` → `lesson_progress`) | Document-relational with reactive queries |
| **Better Auth Fit** | First-class `drizzleAdapter(db, { provider: "sqlite" })` | Requires community/custom Convex adapter |
| **Cloudflare Native** | Runs directly inside Workers with zero extra network hop or vendor billing | External cloud service |
| **Free Tier** | 5 GB storage, 5M row reads/day, 100K row writes/day | 0.5 GB storage, 1M function calls/month |
| **When to reconsider** | — | Only if you add *live real-time multiplayer* Kahoot-style classroom buzzers |

**Verdict:** **Cloudflare D1 + Drizzle ORM** is more than enough and is the cleanest, zero-extra-cost fit for Better Auth, relational teacher/student dashboards, and FSRS spaced-repetition tracking.

---

## 3. Media Storage: Cloudflare R2 (Video Lessons & Audio)
- **Bucket:** `MEDIA_BUCKET` (`hsk-academy-media`), configured in `apps/web/wrangler.jsonc`.
- **Free Tier:** 10 GB/month storage, **zero egress fees**.
- **Usage:**
  - Store short HSK lesson/pronunciation MP4s under `videos/hsk1/lesson-01.mp4` ... `videos/hsk2/lesson-15.mp4`.
  - Serve via a lightweight Worker range-request route (`/api/media/[...key]`) or R2 public custom domain, with metadata tracked in the `video_lessons` D1 table.
  - Spoken Mandarin audio for all 544 words and dialogues uses the browser's native `zh-CN` Web Speech API for $0 cost, with optional R2 MP3 overrides for textbook audio tracks.

---

## 4. Authentication: Better Auth (`@hsk/auth`)
- Configured with `better-auth` + `drizzleAdapter` targeting D1 SQLite tables (`user`, `session`, `account`, `verification`).
- Extended `user` fields: `role` (`student` | `teacher` | `admin`), `xp`, `streakDays`.
- **Mobile-ready:** When `apps/mobile` (Expo) is initialized, add `@better-auth/expo` to `packages/auth` so both Next.js and Expo share the exact same auth backend.

---

## 5. Monorepo Packages & App Layout
- `packages/curriculum` (`@hsk/curriculum`): Static, zero-runtime-cost typed JSON dataset of all 30 HSK 1 & 2 lessons.
- `packages/db` (`@hsk/db`): Drizzle ORM schema + D1 migrations (`drizzle-kit generate`).
- `packages/auth` (`@hsk/auth`): Better Auth server factory + React client.
- `packages/api` (`@hsk/api`): tRPC v11 routers (`curriculum`, `classroom`, `progress`).
- `apps/web` (`@hsk/web`): T3-style Next.js App Router + Tailwind CSS + `hanzi-writer` stroke-tracing canvas + Cloudflare Workers (`wrangler.jsonc`).
- `apps/mobile` (`@hsk/mobile`): Expo workspace ready for React Native.

---

## 6. Deployment Roadmap (Cloudflare)
1. **Install & verify locally:**
   ```bash
   pnpm install
   pnpm typecheck
   pnpm --filter @hsk/web dev
   ```
2. **Provision Cloudflare resources (Free Tier):**
   ```bash
   wrangler d1 create hsk-academy-db
   wrangler r2 bucket create hsk-academy-media
   pnpm db:generate
   wrangler d1 migrations apply hsk-academy-db --remote
   ```
3. **Deploy to Cloudflare Workers** using `vinext` (`npx vinext deploy`) or `@opennextjs/cloudflare`.
