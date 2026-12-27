import { XIcon } from "@phosphor-icons/react";
import { useEffect, useRef, useState, type ReactNode } from "react";

export const Dialog = ({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) => {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const dialog = ref.current!;
    if (!dialog.open) dialog.showModal();
    return () => dialog.close();
  }, []);
  return (
    <dialog
      ref={ref} aria-label={title}
      onCancel={(e) => { e.preventDefault(); onClose(); }}
      onMouseDown={(e) => { if (e.target === ref.current) onClose(); }}
    >
      <div className="dialog">
        <div className="dialog-head">
          <h2>{title}</h2>
          <button className="icon" aria-label="Close" onClick={onClose}><XIcon size={18} /></button>
        </div>
        {children}
      </div>
    </dialog>
  );
};

interface Question { title: string; body: string; yes: string; answer: (yes: boolean) => void }
interface Toast { id: number; text: string; bad?: boolean }

let show: { ask: (q: Question) => void; toast: (t: Toast) => void } | undefined;
let count = 0;

export const ask = (q: Omit<Question, "answer">) => new Promise<boolean>((answer) => show?.ask({ ...q, answer }));
export const toast = (text: string, bad?: boolean) => show?.toast({ id: ++count, text, bad });

export const Overlays = () => {
  const [question, setQuestion] = useState<Question | null>(null);
  const [toasts, setToasts] = useState<Toast[]>([]);
  useEffect(() => {
    show = {
      ask: setQuestion,
      toast: (t) => {
        setToasts((all) => [...all.slice(-2), t]);
        setTimeout(() => setToasts((all) => all.filter((x) => x.id !== t.id)), t.bad ? 9000 : 5000);
      },
    };
  }, []);
  const answer = (yes: boolean) => {
    question?.answer(yes);
    setQuestion(null);
  };
  return (
    <>
      {question && (
        <Dialog title={question.title} onClose={() => answer(false)}>
          <p className="muted">{question.body}</p>
          <div className="dialog-actions">
            <button onClick={() => answer(false)}>Cancel</button>
            <button className="danger" onClick={() => answer(true)}>{question.yes}</button>
          </div>
        </Dialog>
      )}
      <div className="toasts" role="status">
        {toasts.map((t) => <p key={t.id} className={t.bad ? "bad" : ""}>{t.text}</p>)}
      </div>
    </>
  );
};
