import type { ReactNode } from "react";

// the PDF page people get, drawn small
const Sheet = ({ phase, title, draft }: { phase: "in" | "out"; title: string; draft?: boolean }) => (
  <svg className={`sheet ${phase}`} viewBox="0 0 210 280">
    <path className="paper" d="M0 6a6 6 0 0 1 6-6h198a6 6 0 0 1 6 6v268a6 6 0 0 1-6 6H6a6 6 0 0 1-6-6z" />
    <path className="band" d="M0 6a6 6 0 0 1 6-6h198a6 6 0 0 1 6 6v8H0z" />
    <text x="16" y="42">{title}</text>
    <path className="rule" d="M16 54H120M16 64H92" />
    {[78, 172].map((y) => (
      <g key={y}>
        <path className="rule" d={`M16 ${y + 2}H56`} />
        <rect className="photo" x="16" y={y + 10} width="85" height="66" rx="3" />
        <rect className={`photo ${phase === "out" ? "match" : ""}`} x="109" y={y + 10} width="85" height="66" rx="3" />
      </g>
    ))}
    <path className="line" d="M28 154V110H88V154M58 110V154M22 154H95M120 154V110H180V154M150 110V154M114 154H188M36 248V206H70V248M53 206V248M36 227H70M124 248V222H176V248M124 222L132 206H168L176 222" />
    <path className="mark" d="M70 128L82 140M75 126L85 136M162 128L174 140M167 126L177 136" />
    {draft && <text className="stamp" x="105" y="168" transform="rotate(-24 105 158)">DRAFT</text>}
  </svg>
);

const scallops = Array.from({ length: 48 }, (_, i) => {
  const r = i % 2 ? 44 : 50;
  const a = (i / 48) * Math.PI * 2;
  return `${(50 + r * Math.cos(a)).toFixed(1)} ${(50 + r * Math.sin(a)).toFixed(1)}`;
}).join("L");

export const DraftPaper = () => (
  <div className="papers one" aria-hidden="true"><Sheet phase="in" title="Move-in" draft /></div>
);

export const SealedPapers = () => (
  <div className="papers two" aria-hidden="true">
    <Sheet phase="out" title="Move-out" />
    <Sheet phase="in" title="Move-in" />
    <svg className="wax" viewBox="0 0 100 100">
      <path d={`M${scallops}Z`} /><circle cx="50" cy="50" r="36" />
      <text x="50" y="48">Sealed</text><text className="small" x="50" y="62">day one</text>
    </svg>
  </div>
);

const Drawing = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 120 120" aria-hidden="true">{children}</svg>;

export const Umbrella = () => <Drawing><path className="fill" d="M14 62a46 46 0 0 1 92 0z" /><path d="M14 62a46 46 0 0 1 92 0zM60 16V8M60 62V98a9 9 0 0 0 18 0M42 62c0-22 8-38 18-46M78 62c0-22-8-38-18-46" /></Drawing>;
export const Envelope = () => <Drawing><path className="fill" d="M14 48H106V102H14z" /><path d="M14 48H106V102H14zM14 48L60 80L106 48M34 56V16H86V56M44 28H76M44 38H66" /></Drawing>;
export const Clock = () => <Drawing><circle className="fill" cx="60" cy="50" r="34" /><path d="M60 16a34 34 0 1 0 0 68a34 34 0 1 0 0-68M60 30V50L74 58M10 106H110M22 106V92H44V106M33 92V106" /></Drawing>;
export const Curtains = () => <Drawing><path className="fill" d="M24 20H56C56 54 46 76 24 88zM96 20H64C64 54 74 76 96 88z" /><path d="M12 20H108M24 20V100H96V20M24 20H56C56 54 46 76 24 88M96 20H64C64 54 74 76 96 88M16 100H104" /></Drawing>;
export const Phone = () => <Drawing><rect className="fill" x="36" y="12" width="48" height="96" rx="8" /><path d="M44 12H76a8 8 0 0 1 8 8V100a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8zM54 98H66M84 34L66 44L74 56L54 66L60 80" /></Drawing>;
export const Keys = () => <Drawing><circle className="fill" cx="38" cy="38" r="22" /><path d="M38 16a22 22 0 1 0 0 44a22 22 0 1 0 0-44M38 32a6 6 0 1 0 0 12a6 6 0 1 0 0-12M54 54L102 102M90 90L100 80M78 78L88 68" /></Drawing>;
