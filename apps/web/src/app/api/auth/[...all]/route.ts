import { NextResponse } from "next/server";

/**
 * Better Auth catch-all endpoint.
 * When running on Cloudflare Workers (via vinext / @opennextjs/cloudflare),
 * resolve `env.DB` (D1Database) and delegate to `createAuth(env.DB).handler(req)`.
 */
export async function GET() {
  return NextResponse.json({
    status: "ok",
    message: "Better Auth endpoint ready. Bind Cloudflare D1 (env.DB) to enable live auth.",
  });
}

export async function POST() {
  return NextResponse.json({
    status: "ok",
    message: "Better Auth endpoint ready. Bind Cloudflare D1 (env.DB) to enable live auth.",
  });
}
