import { env } from "cloudflare:workers";
import type { RazorpayConfig } from "@hsk/api";

export interface WorkerEnv {
  DB: Parameters<typeof import("@hsk/db").createDb>[0];
  MEDIA_BUCKET?: unknown;
  BETTER_AUTH_SECRET?: string;
  BETTER_AUTH_URL?: string;
  RAZORPAY_KEY_ID?: string;
  RAZORPAY_KEY_SECRET?: string;
  RAZORPAY_WEBHOOK_SECRET?: string;
}

export function getWorkerEnv(): WorkerEnv {
  return env as unknown as WorkerEnv;
}

export function getRazorpayConfig(wEnv: WorkerEnv): RazorpayConfig | null {
  if (!wEnv.RAZORPAY_KEY_ID || !wEnv.RAZORPAY_KEY_SECRET) {
    return null;
  }
  return {
    keyId: wEnv.RAZORPAY_KEY_ID,
    keySecret: wEnv.RAZORPAY_KEY_SECRET,
    webhookSecret: wEnv.RAZORPAY_WEBHOOK_SECRET,
  };
}
