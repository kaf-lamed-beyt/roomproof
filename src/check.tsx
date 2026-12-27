import { FilePdfIcon, SealCheckIcon, SealQuestionIcon, WarningIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { BRAND } from "../shared/brand";
import { checkFile, type Check as Result } from "./lib/api";

const words = (r: Result): [string, string] =>
  r.result === "intact"
    ? ["Nothing has changed", `This file was sealed on ${new Date(r.sealedAt).toLocaleString(undefined, { dateStyle: "long", timeStyle: "short" })}, your local time, and is exactly the same today.`]
    : r.result === "changed"
      ? ["This file has been changed", "It has a seal, but the file no longer matches it. Ask for the original PDF."]
      : ["No seal found", `This is a draft, wasn't made with ${BRAND}, or was saved again by another app, which strips the seal. Ask for the original PDF.`];

export const Check = () => {
  const [name, setName] = useState("");
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState("");

  const check = async (file?: File) => {
    if (!file) return;
    setName(file.name);
    setResult(null);
    setError("");
    try {
      setResult(await checkFile(new Uint8Array(await file.arrayBuffer())));
    } catch (err) {
      setError((err as Error).message);
    }
  };

  return (
    <section className="check">
      <h1>Check a report</h1>
      <p className="muted">See when it was sealed and whether anything has changed since. The file stays on your device.</p>
      <label className="drop card" onDragOver={(e) => e.preventDefault()} onDrop={(e) => { e.preventDefault(); void check(e.dataTransfer.files[0]); }}>
        <FilePdfIcon size={32} />
        <strong>Choose the PDF</strong>
        <span className="muted">or drop it here</span>
        <input type="file" accept="application/pdf" onChange={(e) => { void check(e.target.files?.[0]); e.target.value = ""; }} />
      </label>
      <div aria-live="polite">
        {error && <p className="error">{error}</p>}
        {result && (
          <div className={`card verdict ${result.result}`}>
            <h2>{result.result === "intact" ? <SealCheckIcon size={24} weight="fill" /> : result.result === "changed" ? <WarningIcon size={24} weight="fill" /> : <SealQuestionIcon size={24} weight="fill" />}{words(result)[0]}</h2>
            <p>{words(result)[1]}</p>
            <p className="muted clip">{name}</p>
          </div>
        )}
      </div>
    </section>
  );
};
