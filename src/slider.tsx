import { useRef, type PointerEvent } from "react";
import type { ShowRoom } from "./lib/room";

const START = 52;

export const Slider = ({ room }: { room: ShowRoom }) => {
  const frame = useRef<HTMLDivElement>(null);
  const range = useRef<HTMLInputElement>(null);
  // how far from the line it was grabbed, so the line doesn't jump to the finger
  const grab = useRef<number | null>(null);

  const set = (at: number) => {
    const value = Math.min(100, Math.max(0, at));
    frame.current!.classList.remove("intro");
    frame.current!.style.setProperty("--at", `${value}%`);
    range.current!.value = String(value);
  };
  const pointer = (e: PointerEvent) => {
    const { left, width } = frame.current!.getBoundingClientRect();
    return ((e.clientX - left) / width) * 100;
  };
  const onDown = (e: PointerEvent) => {
    if (e.button) return;
    const at = pointer(e);
    const gap = Number(range.current!.value) - at;
    const near = (Math.abs(gap) / 100) * frame.current!.clientWidth < 32;
    grab.current = near ? gap : 0;
    frame.current!.setPointerCapture(e.pointerId);
    // a finger may only be scrolling past, so touch waits until it moves sideways
    if (e.pointerType === "mouse") set(at + grab.current);
  };
  const onMove = (e: PointerEvent) => { if (grab.current !== null) set(pointer(e) + grab.current); };
  const onUp = (e: PointerEvent) => {
    if (grab.current !== null && e.type === "pointerup") set(pointer(e) + grab.current);
    grab.current = null;
  };

  const [w, h] = room.size;
  const [x, y] = room.ring;
  return (
    <figure className="slider">
      <div
        ref={frame} className="frame intro"
        onPointerDown={onDown} onPointerMove={onMove} onPointerUp={onUp} onPointerCancel={onUp}
        onAnimationEnd={() => frame.current!.classList.remove("intro")}
      >
        {/* same shape as the photo, so the ring stays on the mark however the frame crops it */}
        <div className="view" style={{ aspectRatio: `${w} / ${h}` }}>
          <img src={room.after} alt="The room on the day of moving out" draggable={false} />
        </div>
        <div className="then">
          <div className="view" style={{ aspectRatio: `${w} / ${h}` }}>
            <img src={room.before} alt="The same room on the day of moving in" draggable={false} />
          </div>
        </div>
        <div className="view" style={{ aspectRatio: `${w} / ${h}` }}>
          <span className="ring" style={{ left: `${(x / w) * 100}%`, top: `${(y / h) * 100}%` }} />
        </div>
        <span className="tag then-tag"><b>Moved in</b> 4 January</span>
        <span className="tag now-tag"><b>Moved out</b> 27 December</span>
        <i className="handle" aria-hidden="true"><b /></i>
        <input ref={range} type="range" min="0" max="100" step="any" defaultValue={START} aria-label="Compare move-in with move-out" onChange={(e) => set(Number(e.target.value))} />
      </div>
      <figcaption>An example. Drag across to compare.</figcaption>
    </figure>
  );
};
