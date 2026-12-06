import { createFileRoute } from "@tanstack/react-router";
import { createAuth } from "@hsk/auth";
import { getWorkerEnv } from "../lib/worker-env";

interface R2BucketLike {
  get: (key: string) => Promise<{ body: ReadableStream; httpMetadata?: { contentType?: string }; size: number } | null>;
  put: (key: string, value: ArrayBuffer | ReadableStream, opts?: { httpMetadata?: { contentType?: string } }) => Promise<unknown>;
}

export const Route = createFileRoute("/api/media/$")({
  server: {
    handlers: {
      GET: async ({ params }) => {
        const wEnv = getWorkerEnv();
        const bucket = wEnv.MEDIA_BUCKET as R2BucketLike | undefined;
        const key = params._splat ?? "";
        if (!bucket || !key) {
          return new Response("Not found", { status: 404 });
        }
        const obj = await bucket.get(key);
        if (!obj) {
          return new Response("Video not found", { status: 404 });
        }
        return new Response(obj.body, {
          headers: {
            "Content-Type": obj.httpMetadata?.contentType ?? "video/mp4",
            "Accept-Ranges": "bytes",
            "Cache-Control": "public, max-age=86400",
          },
        });
      },

      PUT: async ({ request, params }) => {
        const wEnv = getWorkerEnv();
        const bucket = wEnv.MEDIA_BUCKET as R2BucketLike | undefined;
        if (!bucket) {
          return Response.json({ error: "R2 MEDIA_BUCKET not configured" }, { status: 500 });
        }
        const auth = createAuth(wEnv.DB, {
          BETTER_AUTH_SECRET: wEnv.BETTER_AUTH_SECRET,
          BETTER_AUTH_URL: wEnv.BETTER_AUTH_URL ?? new URL(request.url).origin,
        });
        const session = await auth.api.getSession({ headers: request.headers }).catch(() => null);
        const role = String((session?.user as Record<string, unknown> | undefined)?.role ?? "student");
        if (!session?.user || (role !== "teacher" && role !== "admin" && role !== "super_admin")) {
          return Response.json({ error: "Teacher permission required to upload media" }, { status: 403 });
        }

        const key = params._splat || `videos/upload-${Date.now()}.mp4`;
        const contentType = request.headers.get("content-type") ?? "video/mp4";
        const buf = await request.arrayBuffer();
        await bucket.put(key, buf, { httpMetadata: { contentType } });
        return Response.json({ ok: true, key, url: `/api/media/${key}` });
      },
    },
  },
});
