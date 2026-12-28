import { XIcon } from "@phosphor-icons/react";
import { useState } from "react";
import { isCounted, setCounted } from "./lib/visits";

const CLOSED = "count-card-closed";

// stays until it's closed. the privacy page passes `always`, so people can come back and change their mind
export const CountCard = ({ always = false }: { always?: boolean }) => {
  const [open, setOpen] = useState(() => always || localStorage.getItem(CLOSED) === null);
  const [on, setOn] = useState(isCounted);
  if (!open) return null;

  const close = () => {
    localStorage.setItem(CLOSED, "1");
    setOpen(false);
  };

  return (
    <aside className="count-card" aria-label="Counting visits">
      <label className="agree">
        <input type="checkbox" checked={on} onChange={(e) => { setCounted(e.target.checked); setOn(e.target.checked); }} />
        <span><b>Count my visits</b></span>
      </label>
      <button className="icon" aria-label="Close" onClick={close}><XIcon size={18} /></button>
      <p className="hint">
        {on ? "It helps us see how many people use the site. No cookies, and never on your report pages." : "Okay, we'll stop from the next page you open."}
        {!always && <> <a href="/fine-print">What we count</a></>}
      </p>
    </aside>
  );
};
