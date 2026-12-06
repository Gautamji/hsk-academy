import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { createDb, schema } from "@hsk/db";

export function createAuth(d1: D1Database, env?: { BETTER_AUTH_SECRET?: string; BETTER_AUTH_URL?: string }) {
  const db = createDb(d1);

  return betterAuth({
    database: drizzleAdapter(db, {
      provider: "sqlite",
      schema: {
        user: schema.user,
        session: schema.session,
        account: schema.account,
        verification: schema.verification,
      },
    }),
    secret: env?.BETTER_AUTH_SECRET ?? "",
    baseURL: env?.BETTER_AUTH_URL ?? "http://localhost:3000",
    emailAndPassword: {
      enabled: true,
    },
    user: {
      additionalFields: {
        role: {
          type: "string",
          defaultValue: "student",
        },
        xp: {
          type: "number",
          defaultValue: 0,
        },
        streakDays: {
          type: "number",
          defaultValue: 0,
        },
      },
    },
  });
}

export type AuthInstance = ReturnType<typeof createAuth>;
