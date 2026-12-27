import { Hono } from "hono";
import { bodyLimit } from "hono/body-limit";
import { HTTPException } from "hono/http-exception";
import { sealMessage, type Seal } from "../shared/seal";
import type { Config, Method } from "../shared/types";
import { assertPaid, methodsFor, openCheckout, PaymentError, priceNgn, priceUsd, type Env } from "./payments";

const UUID = /^[0-9a-f]{8}(-[0-9a-f]{4}){3}-[0-9a-f]{12}$/i;
const CHECKOUT_ID = /^[\w-]{6,100}$/;
const HASH = /^[0-9a-f]{64}$/;
const BOT = /bot|crawl|spider|slurp|preview|facebookexternalhit|whatsapp|lighthouse/i;

const toBase64 = (buffer: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(buffer)));
const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

const EC = { name: "ECDSA", namedCurve: "P-256" };

const loadKeys = async (secret: string) => {
  const signing = await crypto.subtle.importKey("pkcs8", fromBase64(secret), EC, true, ["sign"]);
  const { kty, crv, x, y } = (await crypto.subtle.exportKey("jwk", signing)) as JsonWebKey;
  const checking = await crypto.subtle.importKey("jwk", { kty, crv, x, y }, EC, true, ["verify"]);
  return { signing, publicKey: toBase64((await crypto.subtle.exportKey("spki", checking)) as ArrayBuffer) };
};
let loaded: ReturnType<typeof loadKeys> | undefined;
const keys = (env: Env) => {
  if (!env.SEAL_PRIVATE_KEY) throw new Error("SEAL_PRIVATE_KEY isn't set. Run `pnpm keygen`.");
  return (loaded ??= loadKeys(env.SEAL_PRIVATE_KEY));
};

const app = new Hono<{ Bindings: Env; Variables: { place: { city: string; country: string } } }>();

// read before anything else runs: bodyLimit can swap the request for a copy without `cf`
app.use(async (c, next) => {
  const cf = c.req.raw.cf as { city?: string; country?: string } | undefined;
  c.set("place", { city: cf?.city ?? "", country: cf?.country ?? "" });
  await next();
});

app.use("/api/*", bodyLimit({ maxSize: 4096 }));

app.get("/api/config", async (c) => {
  const { env } = c;
  const usd = `$${priceUsd(env)}`;
  c.header("Cache-Control", "no-store");
  return c.json({
    price: usd,
    publicKey: (await keys(env)).publicKey,
    methods: methodsFor(env, c.get("place").country).map((id) => ({
      id,
      price: id === "bachs_transfer" ? `₦${priceNgn(env).toLocaleString("en-NG")}` : usd,
    })),
    supportEmail: env.SUPPORT_EMAIL ?? "",
  } satisfies Config);
});

app.post("/api/checkout", async (c) => {
  const body = await c.req.json<{ homeId?: unknown; method?: unknown } | null>().catch(() => null);
  if (typeof body?.homeId !== "string" || !UUID.test(body.homeId)) return c.json({ error: "Unknown home." }, 400);
  if (!methodsFor(c.env, c.get("place").country).includes(body.method as Method))
    return c.json({ error: "That way to pay isn't available. Please choose another." }, 400);
  return c.json({ url: await openCheckout(c.env, body.method as Method, body.homeId) });
});

// one payment covers one home, so the home the payment was made for has to match.
// nothing is stored here: the provider holds the payment, and the file holds the seal
app.post("/api/seal", async (c) => {
  const body = await c.req.json<Record<string, unknown> | null>().catch(() => null);
  const { homeId, hash } = body ?? {};
  const { provider, id } = (body?.payment ?? {}) as Record<string, unknown>;
  if (
    typeof homeId !== "string" || !UUID.test(homeId) ||
    typeof hash !== "string" || !HASH.test(hash) ||
    (provider !== "polar" && provider !== "bachs") ||
    typeof id !== "string" || !(provider === "polar" ? UUID : CHECKOUT_ID).test(id)
  )
    return c.json({ error: "Something was missing from that request." }, 400);

  await assertPaid(c.env, { provider, id }, homeId);

  const sealedAt = new Date().toISOString();
  const signature = await crypto.subtle.sign(
    { name: "ECDSA", hash: "SHA-256" },
    (await keys(c.env)).signing,
    new TextEncoder().encode(sealMessage(hash, sealedAt)),
  );
  return c.json({ v: 1, hash, sealedAt, sig: toBase64(signature) } satisfies Seal);
});

app.all("/api/*", (c) => c.json({ error: "Not found." }, 404));

// Cloudflare already knows roughly where a request comes from, so the page can name the
// reader's city without asking them or telling anyone else. nothing is stored. search
// engines and link previews get the plain page, or they'd show their own city to everyone
app.get("*", async (c) => {
  const page = await c.env.ASSETS.fetch(c.req.raw);
  if (!page.headers.get("Content-Type")?.includes("text/html") || BOT.test(c.req.header("User-Agent") ?? "")) return page;
    const out = new HTMLRewriter()
    .on('meta[name="place"]', {
      element: (el) => void el.setAttribute("content", JSON.stringify(c.get("place"))),
    })
    .transform(new Response(page.body, page));
  out.headers.set("Cache-Control", "private, no-store");
  out.headers.delete("ETag");
  return out;
});

app.onError((err, c) => {
  if (err instanceof PaymentError) return c.json({ error: err.message }, err.status);
  if (err instanceof HTTPException) return c.json({ error: "That request couldn't be read." }, err.status);
  console.error(err);
  return c.json({ error: "Something went wrong. Please try again." }, 500);
});

export default app;
