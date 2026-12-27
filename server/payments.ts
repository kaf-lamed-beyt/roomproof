import type { Method, Payment } from "../shared/types";

export interface Env {
  ASSETS: Fetcher;
  APP_URL: string;
  SEAL_PRIVATE_KEY: string;
  PRICE_USD?: string;
  PRICE_NGN?: string;
  POLAR_API_URL?: string;
  POLAR_ACCESS_TOKEN?: string;
  POLAR_PRODUCT_ID?: string;
  BACHS_API_URL?: string;
  BACHS_SECRET_KEY?: string;
  SUPPORT_EMAIL?: string;
}

export const priceUsd = (env: Env) => Number(env.PRICE_USD) || 9;
export const priceNgn = (env: Env) => Number(env.PRICE_NGN) || 0;

const polarOn = (env: Env) => Boolean(env.POLAR_ACCESS_TOKEN && env.POLAR_PRODUCT_ID);
const bachsOn = (env: Env) => Boolean(env.BACHS_SECRET_KEY);

// Nigerian buyers see the naira transfer first, since it needs no dollar card. everyone
// else sees Polar first. either provider works alone if the other has no keys
export const methodsFor = (env: Env, country: string): Method[] => {
  const cards: Method[] = [...(polarOn(env) ? ["polar" as const] : []), ...(bachsOn(env) ? ["bachs_card" as const] : [])];
  return country === "NG" && bachsOn(env) && priceNgn(env) ? ["bachs_transfer", ...cards] : cards;
};

export class PaymentError extends Error {
  constructor(message: string, public status: 402 | 409 | 502) {
    super(message);
  }
}

const unreachable = (name: string) =>
  new PaymentError(`Couldn't reach ${name}. Please try again in a minute.`, 502);

const call = async <T>(name: string, url: string, token: string, init: RequestInit): Promise<T | null> => {
  let res: Response;
  try {
    res = await fetch(url, {
      ...init,
      headers: { Authorization: `Bearer ${token}`, "Content-Type": "application/json", ...init.headers },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw unreachable(name);
  }
  if (res.status === 404) return null;
  if (!res.ok) {
    console.error(`${name} ${init.method ?? "GET"} failed`, res.status, (await res.text()).slice(0, 500));
    throw unreachable(name);
  }
  return res.json<T>();
};

const polar = <T>(env: Env, path: string, init: RequestInit = {}) =>
  call<T>("Polar", `${env.POLAR_API_URL || "https://sandbox-api.polar.sh"}/v1/${path}`, env.POLAR_ACCESS_TOKEN!, {
    ...init,
    headers: { "Polar-Version": "2026-10" },
  });

// the key decides the environment: sandbox keys only work on the sandbox host
const bachs = <T>(env: Env, path: string, init: RequestInit = {}) =>
  call<T>(
    "BACHS",
    `${env.BACHS_API_URL || (env.BACHS_SECRET_KEY!.startsWith("sk_live_") ? "https://api.bachs.io" : "https://sandbox-api.bachs.io")}/v1/${path}`,
    env.BACHS_SECRET_KEY!,
    init,
  );

export const openCheckout = async (env: Env, method: Method, homeId: string): Promise<string> => {
  const app = env.APP_URL.replace(/\/$/, "");
  if (method === "polar") {
    const checkout = await polar<{ url: string }>(env, "checkouts/", {
      method: "POST",
      body: JSON.stringify({
        products: [env.POLAR_PRODUCT_ID],
        // Polar swaps in the id, so the braces have to stay as they are
        success_url: `${app}/home/${homeId}?via=polar&checkout_id={CHECKOUT_ID}`,
        metadata: { home_id: homeId },
      }),
    });
    if (!checkout) throw unreachable("Polar");
    return checkout.url;
  }
  const transfer = method === "bachs_transfer";
  const reference = `home-${crypto.randomUUID()}`;
  const checkout = await bachs<{ checkout_url: string }>(env, "checkout-sessions", {
    method: "POST",
    headers: { "Idempotency-Key": reference },
    body: JSON.stringify({
      pricing: transfer
        ? { currency: "NGN", amount: priceNgn(env).toFixed(2) }
        : { currency: "USD", amount: priceUsd(env).toFixed(2) },
      payment_method_types: [transfer ? "NGN_BANK_TRANSFER" : "USD_CARD"],
      // BACHS adds checkout_id to this itself
      success_url: `${app}/home/${homeId}?via=bachs`,
      cancel_url: `${app}/home/${homeId}`,
      reference,
      metadata: { home_id: homeId },
    }),
  });
  if (!checkout) throw unreachable("BACHS");
  return checkout.checkout_url;
};

const missing = () => new PaymentError("We couldn't find that payment.", 402);
const otherHome = () => new PaymentError("That payment was for a different home.", 402);
const pending = () => new PaymentError("Your payment is still going through. Try again in a minute.", 409);
const refunded = () => new PaymentError("That payment was refunded, so it no longer covers this home. Pay again to seal it.", 402);
const failed = () => new PaymentError("That payment didn't go through.", 402);

const assertPolar = async (env: Env, id: string, homeId: string) => {
  if (!polarOn(env)) throw missing();
  // a refund shows on the order, not on the checkout
  const [checkout, orders] = await Promise.all([
    polar<{ status: string; product_id: string | null; metadata?: Record<string, unknown> }>(env, `checkouts/${id}`),
    polar<{ items: { status: string }[] }>(env, `orders/?checkout_id=${id}`),
  ]);
  if (!checkout) throw missing();
  if (checkout.product_id !== env.POLAR_PRODUCT_ID || checkout.metadata?.home_id !== homeId) throw otherHome();
  // "confirmed" only means the buyer pressed pay
  if (checkout.status === "confirmed") throw pending();
  if (checkout.status !== "succeeded") throw failed();
  const statuses = orders?.items.map((order) => order.status) ?? [];
  if (statuses.some((s) => s === "refunded" || s === "void")) throw refunded();
  // giving someone part of their money back leaves the home paid for. an order that
  // hasn't appeared yet can't be called paid, so it waits
  if (!statuses.some((s) => s === "paid" || s === "partially_refunded")) throw pending();
};

const assertBachs = async (env: Env, id: string, homeId: string) => {
  if (!bachsOn(env)) throw missing();
  const session = await bachs<{
    status: string;
    metadata: Record<string, unknown> | null;
    charge: { payment_id: string; status: string; refunds?: string[] | null } | null;
  }>(env, `checkout-sessions/${id}`);
  if (!session) throw missing();
  if (session.metadata?.home_id !== homeId) throw otherHome();
  const charge = session.charge;
  // a transfer can land a minute or two after the buyer is sent back
  if (!charge) throw session.status === "open" || session.status === "completed" ? pending() : failed();
  if (charge.status === "refunded" || charge.status === "auto_refunded") throw refunded();
  if (["pending", "processing", "created"].includes(charge.status)) throw pending();
  if (!["succeeded", "accepted", "overpaid", "partially_refunded"].includes(charge.status)) throw failed();
  // while a refund is on its way the charge still says it was paid. a refund that failed
  // stays listed too, so ask which one is live
  if (charge.refunds?.length && charge.status !== "partially_refunded") {
    const refund = await bachs<{ status: string }>(env, `refunds/by-charge/${encodeURIComponent(charge.payment_id)}`);
    if (refund && refund.status !== "failed") throw refunded();
  }
};

// asked every time a report is sealed, so a refund ends it straight away
export const assertPaid = (env: Env, payment: Payment, homeId: string) =>
  payment.provider === "polar" ? assertPolar(env, payment.id, homeId) : assertBachs(env, payment.id, homeId);
