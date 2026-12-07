import { createFileRoute } from "@tanstack/react-router";
import { fetchRequestHandler } from "@trpc/server/adapters/fetch";
import { appRouter } from "@hsk/api";
import { createAuth } from "@hsk/auth";
import { createDb } from "@hsk/db";
import { getRazorpayConfig, getWorkerEnv } from "../lib/worker-env";

async function handleTrpc(request: Request) {
  const wEnv = getWorkerEnv();
  const db = createDb(wEnv.DB);
  const auth = createAuth(wEnv.DB, {
    BETTER_AUTH_SECRET: wEnv.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: wEnv.BETTER_AUTH_URL ?? new URL(request.url).origin,
    GOOGLE_CLIENT_ID: wEnv.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: wEnv.GOOGLE_CLIENT_SECRET,
  });

  const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
  const sessionUser = session?.user
    ? {
        id: session.user.id,
        name: session.user.name,
        email: session.user.email,
        role: String((session.user as Record<string, unknown>).role ?? "student"),
      }
    : null;

  return fetchRequestHandler({
    endpoint: "/api/trpc",
    req: request,
    router: appRouter,
    createContext: () => ({
      db,
      user: sessionUser,
      razorpay: getRazorpayConfig(wEnv),
    }),
  });
}

export const Route = createFileRoute("/api/trpc/$")({
  server: {
    handlers: {
      GET: ({ request }) => handleTrpc(request),
      POST: ({ request }) => handleTrpc(request),
    },
  },
});
