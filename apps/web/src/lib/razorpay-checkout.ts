export interface RazorpaySuccessPayload {
  razorpay_payment_id: string;
  razorpay_order_id?: string;
  razorpay_subscription_id?: string;
  razorpay_signature: string;
}

declare global {
  interface Window {
    Razorpay?: new (options: Record<string, unknown>) => { open: () => void };
  }
}

export async function loadRazorpayScript(): Promise<boolean> {
  if (typeof window === "undefined") return false;
  if (window.Razorpay) return true;

  return new Promise((resolve) => {
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export async function openRazorpayCheckout(options: {
  key: string;
  name: string;
  description: string;
  orderId?: string;
  subscriptionId?: string;
  amountInPaise?: number;
  prefillEmail?: string;
  prefillName?: string;
  onSuccess: (payload: RazorpaySuccessPayload) => Promise<void> | void;
  onError?: (message: string) => void;
}) {
  const loaded = await loadRazorpayScript();
  if (!loaded || !window.Razorpay) {
    options.onError?.("Could not load Razorpay Checkout.");
    return;
  }

  const rzp = new window.Razorpay({
    key: options.key,
    name: options.name,
    description: options.description,
    order_id: options.orderId,
    subscription_id: options.subscriptionId,
    amount: options.amountInPaise,
    currency: "INR",
    prefill: {
      name: options.prefillName ?? "",
      email: options.prefillEmail ?? "",
    },
    theme: { color: "#dc2626" },
    handler: (resp: RazorpaySuccessPayload) => {
      void options.onSuccess(resp);
    },
  });

  rzp.open();
}
