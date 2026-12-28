export interface Env {
  ASSETS: Fetcher;
  APP_URL: string;
  SEAL_PRIVATE_KEY: string;
  PRICE_USD?: string;
  // what buyers in the UK and Nigeria pay. blank charges them in dollars like everyone else
  PRICE_GBP?: string;
  PRICE_NGN?: string;
  POLAR_API_URL?: string;
  POLAR_ACCESS_TOKEN?: string;
  POLAR_PRODUCT_ID?: string;
  SUPPORT_EMAIL?: string;
  // "off" on the test site: nobody can pay or seal there, whatever keys it holds
  SEALING?: string;
}

// the page and the checkout both read this, so nobody is shown one currency and charged in another
export const priceFor = (env: Env, country: string) => {
  const gbp = Number(env.PRICE_GBP);
  const ngn = Number(env.PRICE_NGN);
  if (country === "GB" && gbp) return { currency: "gbp", label: `£${gbp}` };
  if (country === "NG" && ngn) return { currency: "ngn", label: `₦${ngn.toLocaleString("en")}` };
  return { currency: "usd", label: `$${Number(env.PRICE_USD) || 9}` };
};

export const canPay = (env: Env) => env.SEALING !== "off" && Boolean(env.POLAR_ACCESS_TOKEN && env.POLAR_PRODUCT_ID);

export class PaymentError extends Error {
  constructor(message: string, public status: 402 | 409 | 502) {
    super(message);
  }
}

const unreachable = () => new PaymentError("Couldn't reach Polar. Please try again in a minute.", 502);

const polar = async <T>(env: Env, path: string, init: RequestInit = {}): Promise<T | null> => {
  let res: Response;
  try {
    res = await fetch(`${env.POLAR_API_URL || "https://sandbox-api.polar.sh"}/v1/${path}`, {
      ...init,
      headers: {
        Authorization: `Bearer ${env.POLAR_ACCESS_TOKEN}`, "Content-Type": "application/json", "Polar-Version": "2026-10",
      },
      signal: AbortSignal.timeout(15_000),
    });
  } catch {
    throw unreachable();
  }
  if (res.status === 404) return null;
  if (!res.ok) {
    console.error(`Polar ${init.method ?? "GET"} failed`, res.status, (await res.text()).slice(0, 500));
    throw unreachable();
  }
  return res.json<T>();
};

export const openCheckout = async (env: Env, homeId: string, buyer: { country: string; ip?: string }): Promise<string> => {
  const checkout = await polar<{ url: string }>(env, "checkouts/", {
    method: "POST",
    body: JSON.stringify({
      products: [env.POLAR_PRODUCT_ID],
      currency: priceFor(env, buyer.country).currency,
      // without it Polar sees this server's address and guesses the wrong billing country
      customer_ip_address: buyer.ip,
      // Polar swaps in the id, so the braces have to stay as they are
      success_url: `${env.APP_URL.replace(/\/$/, "")}/home/${homeId}?checkout_id={CHECKOUT_ID}`,
      // kept with the payment, in case someone disputes it
      metadata: { home_id: homeId, agreed_no_refund_once_sealed: new Date().toISOString() },
    }),
  });
  if (!checkout) throw unreachable();
  return checkout.url;
};

const missing = () => new PaymentError("We couldn't find that payment.", 402);
const otherHome = () => new PaymentError("That payment was for a different home.", 402);
const pending = () => new PaymentError("Your payment is still going through. Try again in a minute.", 409);
const refunded = () => new PaymentError("That payment was refunded, so it no longer covers this home. Pay again to seal it.", 402);
const failed = () => new PaymentError("That payment didn't go through.", 402);

// asked every time a report is sealed, so a refund ends it straight away
export const assertPaid = async (env: Env, id: string, homeId: string) => {
  if (!canPay(env)) throw missing();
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
