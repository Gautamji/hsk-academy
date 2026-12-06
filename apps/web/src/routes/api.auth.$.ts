import { createFileRoute } from "@tanstack/react-router";

async function handleAuth() {
  return Response.json({
    status: "ok",
    message: "Better Auth (with Bearer plugin for Tauri) ready. Bind Cloudflare D1 env.DB to enable live auth.",
  });
}

export const Route = createFileRoute("/api/auth/$")({
  server: {
    handlers: {
      GET: () => handleAuth(),
      POST: () => handleAuth(),
    },
  },
});
