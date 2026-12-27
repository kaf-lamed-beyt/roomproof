import { sealMessage, splitSeal, type Seal } from "../../shared/seal";
import type { Config, Method, Payment } from "../../shared/types";
import { BRAND } from "../../shared/brand";
import { sha256 } from "./photo";

export class ApiError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

const call = async <T>(path: string, body?: unknown): Promise<T> => {
  const res = await fetch(`/api/${path}`, body === undefined ? undefined : {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(body),
  }).catch(() => {
    throw new ApiError(`Couldn't reach ${BRAND}. Check your connection and try again.`, 0);
  });
  const data = (await res.json().catch(() => null)) as (T & { error?: string }) | null;
  if (!res.ok || !data) throw new ApiError(data?.error ?? "Something went wrong. Please try again.", res.status);
  return data as T;
};

let config: Promise<Config> | undefined;
export const getConfig = () =>
  (config ??= call<Config>("config").catch((err) => {
    config = undefined;
    throw err;
  }));

export const startCheckout = (homeId: string, method: Method) =>
  call<{ url: string }>("checkout", { homeId, method });
export const requestSeal = (body: { homeId: string; payment: Payment; hash: string }) =>
  call<Seal>("seal", body);

const fromBase64 = (text: string) => Uint8Array.from(atob(text), (c) => c.charCodeAt(0));

export type Check = { result: "intact"; sealedAt: string } | { result: "changed" } | { result: "unsealed" };

export const checkFile = async (file: Uint8Array): Promise<Check> => {
  const split = splitSeal(file);
  if (!split) return { result: "unsealed" };
  const { pdf, seal } = split;
  const { publicKey } = await getConfig();
  const key = await crypto.subtle.importKey(
    "spki", fromBase64(publicKey), { name: "ECDSA", namedCurve: "P-256" }, false, ["verify"],
  );
  let signed = false;
  try {
    signed = await crypto.subtle.verify(
      { name: "ECDSA", hash: "SHA-256" }, key, fromBase64(seal.sig),
      new TextEncoder().encode(sealMessage(seal.hash, seal.sealedAt)),
    );
  } catch {
    // a mangled signature isn't valid base64
  }
  return signed && (await sha256(new Uint8Array(pdf))) === seal.hash
    ? { result: "intact", sealedAt: seal.sealedAt }
    : { result: "changed" };
};
