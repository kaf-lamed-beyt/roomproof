// A seal says one thing: this exact file existed at this time and hasn't changed since.
// The server signs the file's SHA-256 and the time. The seal is then added after the
// PDF's last byte, where PDF readers ignore it, so the file carries its own proof.
// The product's name is kept out of both, so changing it never breaks an old seal.

export interface Seal {
  v: 1;
  hash: string;
  sealedAt: string;
  sig: string;
}

export const sealMessage = (hash: string, sealedAt: string) => `sealed-report.v1\n${hash}\n${sealedAt}`;

const MARK = "\n%Report-Seal:";

export const addSeal = (pdf: Uint8Array, seal: Seal) => {
  const tail = new TextEncoder().encode(`${MARK}${JSON.stringify(seal)}\n`);
  const out = new Uint8Array(pdf.length + tail.length);
  out.set(pdf);
  out.set(tail, pdf.length);
  return out;
};

export const splitSeal = (file: Uint8Array): { pdf: Uint8Array; seal: Seal } | null => {
  // latin1 keeps one character per byte, so an index in the text is an index in the file
  const from = Math.max(0, file.length - 1024);
  const tail = Array.from(file.subarray(from), (b) => String.fromCharCode(b)).join("");
  const at = tail.lastIndexOf(MARK);
  if (at < 0) return null;
  try {
    // JSON.parse refuses anything after the closing brace, so nothing can be added past the seal
    const seal = JSON.parse(tail.slice(at + MARK.length)) as Seal;
    if (seal?.v !== 1 || ![seal.hash, seal.sealedAt, seal.sig].every((s) => typeof s === "string")) return null;
    return { pdf: file.subarray(0, from + at), seal };
  } catch {
    return null;
  }
};
