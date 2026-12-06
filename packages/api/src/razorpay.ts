export interface RazorpayConfig {
  keyId: string;
  keySecret: string;
  webhookSecret?: string;
  plans?: {
    student_monthly?: string;
    student_yearly?: string;
    teacher_pro?: string;
  };
}

function toBase64(str: string): string {
  return btoa(str);
}

async function hmacSha256Hex(secret: string, payload: string): Promise<string> {
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"]
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(payload));
  return Array.from(new Uint8Array(sig))
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
}

export async function verifyRazorpaySignature(
  payload: string,
  expectedSignature: string,
  secret: string
): Promise<boolean> {
  const computed = await hmacSha256Hex(secret, payload);
  return computed === expectedSignature;
}

export async function createRazorpaySubscription(
  cfg: RazorpayConfig,
  params: { planId: string; totalCount?: number; notes?: Record<string, string> }
) {
  const res = await fetch("https://api.razorpay.com/v1/subscriptions", {
    method: "POST",
    headers: {
      Authorization: `Basic ${toBase64(`${cfg.keyId}:${cfg.keySecret}`)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      plan_id: params.planId,
      total_count: params.totalCount ?? 12,
      customer_notify: 1,
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay subscription creation failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as {
    id: string;
    plan_id: string;
    status: string;
    short_url?: string;
  };
}

export async function createRazorpayOrder(
  cfg: RazorpayConfig,
  params: { amountInPaise: number; currency?: string; receipt: string; notes?: Record<string, string> }
) {
  const res = await fetch("https://api.razorpay.com/v1/orders", {
    method: "POST",
    headers: {
      Authorization: `Basic ${toBase64(`${cfg.keyId}:${cfg.keySecret}`)}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      amount: params.amountInPaise,
      currency: params.currency ?? "INR",
      receipt: params.receipt,
      notes: params.notes ?? {},
    }),
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`Razorpay order creation failed (${res.status}): ${errText}`);
  }

  return (await res.json()) as {
    id: string;
    amount: number;
    currency: string;
    status: string;
  };
}
