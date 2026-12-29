// The switch on Admin → Payments, and whether the app has what it needs to
// take a payment. Pure: load.ts reads the real values.

export const MODES = ["off", "admin", "on"] as const;
export type PaymentMode = (typeof MODES)[number];

export const isMode = (v: unknown): v is PaymentMode => typeof v === "string" && (MODES as readonly string[]).includes(v);

/** Which of the three secrets are set, and which of Stripe's two worlds the key belongs to. Never the values. */
export type Setup = { stripeKey: "live" | "test" | null; webhook: boolean; database: boolean };

export function readSetup(env: Record<string, string | undefined>): Setup {
  const key = env.STRIPE_SECRET_KEY?.trim() ?? "";
  return {
    stripeKey: /^(sk|rk)_live_/.test(key) ? "live" : /^(sk|rk)_test_/.test(key) ? "test" : null,
    webhook: Boolean(env.STRIPE_WEBHOOK_SECRET?.trim()),
    database: Boolean(env.SUPABASE_SECRET_KEY?.trim()),
  };
}

/**
 * Why the switch cannot be put to `mode` yet, or null when it can. Off is
 * always allowed. On needs Stripe's live key: with the test key, anyone could
 * "pay" with a made-up card.
 */
export function modeRefusal(mode: PaymentMode, s: Setup): string | null {
  if (mode === "off") return null;
  if (!s.stripeKey || !s.webhook || !s.database) return "Payments are not set up yet: see What is set up, below.";
  if (mode === "on" && s.stripeKey !== "live") return "Stripe is in test mode, so only you can use it. Everyone needs the live key.";
  return null;
}

/** Whether this person is offered the paid plans. */
export const canBuy = (mode: PaymentMode, admin: boolean): boolean => mode === "on" || (mode === "admin" && admin);
