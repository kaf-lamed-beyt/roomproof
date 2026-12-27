import type { ReactNode } from "react";
import type { ShowRoom } from "./lib/room";

type Mark = ShowRoom["marks"][number];

const Crop = ({ room, mark, later }: { room: ShowRoom; mark: Mark; later?: boolean }) => {
  const [x, y, w, h] = mark.box;
  const style = { width: `${(room.size[0] / w) * 100}%`, left: `${(-x / w) * 100}%`, top: `${(-y / h) * 100}%` };
  return (
    <span className="crop" style={{ aspectRatio: `${w} / ${h}` }}>
      <img loading="lazy" src={later ? room.after : room.before} alt="" style={style} />
    </span>
  );
};

// the PDF pages people get
export const PairSheet = ({ room, small }: { room: ShowRoom; small?: boolean }) => (
  <div className={`sheet ${small ? "small" : ""}`} role="img" aria-label="An example page. Each move-in photo sits beside the same photo from move-out.">
    <div className="sheet-head"><b>Living room</b><span>Move-out report</span></div>
    <div className="sheet-row names"><span><i className="dot in" />Moved in</span><span><i className="dot out" />Moved out</span></div>
    {room.marks.slice(0, small ? 2 : 3).map((mark) => (
      <div className="sheet-row" key={mark.name}>
        <div><Crop room={room} mark={mark} /><p>{mark.name}</p></div>
        <div><Crop room={room} mark={mark} later /><p>No change</p></div>
      </div>
    ))}
    <p className="sheet-foot">Sealed 27 December, 16:20</p>
  </div>
);

export const MoveInSheet = ({ room, draft }: { room: ShowRoom; draft?: boolean }) => (
  <div className="sheet small" aria-hidden="true">
    <div className="sheet-head"><b>Living room</b><span>Move-in report</span></div>
    {[room.marks.slice(0, 2), room.marks.slice(2)].map((marks, i) => (
      <div className="sheet-row" key={i}>{marks.map((mark) => <div key={mark.name}><Crop room={room} mark={mark} /><p>{mark.name}</p></div>)}</div>
    ))}
    {draft && <strong className="stamp">Draft</strong>}
  </div>
);

const Drawing = ({ children }: { children: ReactNode }) => <svg viewBox="0 0 120 120" aria-hidden="true">{children}</svg>;

export const Umbrella = () => <Drawing><path className="fill" d="M14 62a46 46 0 0 1 92 0z" /><path d="M14 62a46 46 0 0 1 92 0zM60 16V8M60 62V98a9 9 0 0 0 18 0M42 62c0-22 8-38 18-46M78 62c0-22-8-38-18-46" /></Drawing>;
export const Envelope = () => <Drawing><path className="fill" d="M14 48H106V102H14z" /><path d="M14 48H106V102H14zM14 48L60 80L106 48M34 56V16H86V56M44 28H76M44 38H66" /></Drawing>;
export const Clock = () => <Drawing><circle className="fill" cx="60" cy="50" r="34" /><path d="M60 16a34 34 0 1 0 0 68a34 34 0 1 0 0-68M60 30V50L74 58M10 106H110M22 106V92H44V106M33 92V106" /></Drawing>;
export const Curtains = () => <Drawing><path className="fill" d="M24 20H56C56 54 46 76 24 88zM96 20H64C64 54 74 76 96 88z" /><path d="M12 20H108M24 20V100H96V20M24 20H56C56 54 46 76 24 88M96 20H64C64 54 74 76 96 88M16 100H104" /></Drawing>;
export const Phone = () => <Drawing><rect className="fill" x="36" y="12" width="48" height="96" rx="8" /><path d="M44 12H76a8 8 0 0 1 8 8V100a8 8 0 0 1-8 8H44a8 8 0 0 1-8-8V20a8 8 0 0 1 8-8zM54 98H66M84 34L66 44L74 56L54 66L60 80" /></Drawing>;
export const Keys = () => <Drawing><circle className="fill" cx="38" cy="38" r="22" /><path d="M38 16a22 22 0 1 0 0 44a22 22 0 1 0 0-44M38 32a6 6 0 1 0 0 12a6 6 0 1 0 0-12M54 54L102 102M90 90L100 80M78 78L88 68" /></Drawing>;
