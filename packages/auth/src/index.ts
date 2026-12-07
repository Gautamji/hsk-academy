import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { bearer } from "better-auth/plugins";
import { createDb, schema } from "@hsk/db";

export function createAuth(
  d1: Parameters<typeof createDb>[0],
  env?: {
    BETTER_AUTH_SECRET?: string;
    BETTER_AUTH_URL?: string;
    GOOGLE_CLIENT_ID?: string;
    GOOGLE_CLIENT_SECRET?: string;
  }
) {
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
    plugins: [bearer()],
    secret: env?.BETTER_AUTH_SECRET ?? "",
    baseURL: env?.BETTER_AUTH_URL ?? "http://localhost:3000",
    emailAndPassword: {
      enabled: false,
    },
    socialProviders: {
      google: {
        clientId: env?.GOOGLE_CLIENT_ID ?? "",
        clientSecret: env?.GOOGLE_CLIENT_SECRET ?? "",
      },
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
