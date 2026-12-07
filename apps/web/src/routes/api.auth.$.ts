import { createFileRoute } from "@tanstack/react-router";
import { createAuth } from "@hsk/auth";
import { getWorkerEnv } from "../lib/worker-env";

async function handleAuth(request: Request) {
  const wEnv = getWorkerEnv();
  const auth = createAuth(wEnv.DB, {
    BETTER_AUTH_SECRET: wEnv.BETTER_AUTH_SECRET,
    BETTER_AUTH_URL: wEnv.BETTER_AUTH_URL ?? new URL(request.url).origin,
    GOOGLE_CLIENT_ID: wEnv.GOOGLE_CLIENT_ID,
    GOOGLE_CLIENT_SECRET: wEnv.GOOGLE_CLIENT_SECRET,
  });
  return auth.handler(request);
}

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: ({ request }) => handleAuth(request),
      POST: ({ request }) => handleAuth(request),
    },
  },
});
