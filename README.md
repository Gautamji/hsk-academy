# HSK Academy (新HSK教程 1 & 2)

A Duolingo-style Chinese learning platform + Khan Academy-style teacher/homework dashboard built as a **Turborepo monorepo** for **Cloudflare Workers + D1 + R2** (web) and **Expo** (mobile).

## Monorepo Structure

```text
hsk-academy/
├── apps/
│   ├── web/                 # T3-style Next.js App Router (Tailwind, tRPC, Better Auth) -> Cloudflare Workers
│   └── mobile/              # Expo (React Native) mobile app (planned, shares @hsk/api, @hsk/auth, @hsk/curriculum)
├── packages/
│   ├── curriculum/          # Typed HSK 1 & HSK 2 JSON dataset (30 lessons, 544 vocab, 86 grammar, 926 exercises)
│   ├── db/                  # Drizzle ORM schema for Cloudflare D1 (Better Auth + classrooms + mastery + FSRS)
│   ├── auth/                # Better Auth server & client config (Drizzle D1 adapter + Expo plugin ready)
│   └── api/                 # Shared tRPC routers (curriculum, classrooms, assignments, progress, media)
└── docs/
    └── ARCHITECTURE_PLAN.md # Full architecture, D1 vs Convex analysis, R2 media, and roadmap
```

## Quick Start

```bash
pnpm install
pnpm typecheck
pnpm dev
```

See [docs/ARCHITECTURE_PLAN.md](docs/ARCHITECTURE_PLAN.md) for the complete architecture plan and Cloudflare deployment setup.
