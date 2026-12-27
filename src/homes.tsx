import { ArrowRightIcon, FolderOpenIcon, PlusIcon, TrashIcon } from "@phosphor-icons/react";
import { useEffect, useState, type FormEvent } from "react";
import { go, Link } from "./app";
import { checkFile } from "./lib/api";
import { listHomes, loadHome, newHome, removeHome, saveHome } from "./lib/store";
import { contentsOf, countPhotos, phaseName, sealState, type Home, type Phase } from "./lib/types";
import { ask, Dialog, toast } from "./ui";

export const day = (iso: string) => new Date(iso).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" });

const SIZES = ["Studio", "1 bed", "2 bed", "3 bed", "4 bed"];

export const NewHome = ({ onClose }: { onClose: () => void }) => {
  const [address, setAddress] = useState("");
  const [people, setPeople] = useState("");
  const [bedrooms, setBedrooms] = useState(1);

  const create = async (e: FormEvent) => {
    e.preventDefault();
    if (!address.trim()) return;
    const home = newHome(address.trim(), people.trim(), bedrooms);
    try {
      await saveHome(home);
      void navigator.storage?.persist?.();
      onClose();
      go(`/home/${home.id}`);
    } catch {
      toast("This browser couldn't save your home. Try a normal window, not a private one.", true);
    }
  };

  return (
    <Dialog title="Which home is it?" onClose={onClose}>
      <form onSubmit={create} className="fields">
        <label>Address
          <input autoFocus required value={address} onChange={(e) => setAddress(e.target.value)} placeholder="Flat 4, 18 Mill Street" autoComplete="street-address" />
        </label>
        <label>You and your landlord <span className="muted">(optional)</span>
          <input value={people} onChange={(e) => setPeople(e.target.value)} placeholder="Names, as they'll show on the report" />
        </label>
        <fieldset>
          <legend>Size</legend>
          <div className="choices">
            {SIZES.map((size, i) => (
              <label key={size}><input type="radio" name="size" checked={bedrooms === i} onChange={() => setBedrooms(i)} /><span>{size}</span></label>
            ))}
          </div>
          <p className="hint">This sets up your list of rooms. You can add or remove any of them.</p>
        </fieldset>
        <button className="primary big">Start with the entrance <ArrowRightIcon size={18} weight="bold" /></button>
      </form>
    </Dialog>
  );
};

const Line = ({ home, phase }: { home: Home; phase: Phase }) => {
  const photos = countPhotos(home, phase);
  const state = sealState(home, phase);
  return (
    <div className="line">
      <span><i className={`dot ${phase}`} />{phaseName[phase]}</span>
      <span className={state === "current" ? "good" : state === "changed" ? "warn" : "muted"}>
        {state === "current" ? `Sealed ${day(home.sealed![phase]!.at)}`
          : state === "changed" ? "Changed since it was sealed"
          : photos ? `${photos} ${photos === 1 ? "photo" : "photos"}, not sealed`
          : phase === "in" ? "No photos yet" : "For when you leave"}
      </span>
    </div>
  );
};

export const Homes = ({ onStart }: { onStart: () => void }) => {
  const [homes, setHomes] = useState<Home[] | null>(null);

  useEffect(() => {
    listHomes().then(setHomes, () => {
      setHomes([]);
      toast("This browser is blocking storage, so homes can't be saved. Private windows often do this.", true);
    });
  }, []);

  const open = async (file?: File) => {
    if (!file) return;
    try {
      const bytes = new Uint8Array(await file.arrayBuffer());
      const { openReport } = await import("./lib/pdf");
      const { home, phase } = await openReport(bytes);
      const check = await checkFile(bytes).catch(() => null);
      if (check?.result === "changed") throw new Error("That PDF was changed after it was sealed, so it can't be opened here. Look for the original.");
      if (check?.result === "intact") home.sealed = { ...home.sealed, [phase]: { at: check.sealedAt, contents: contentsOf(home, phase) } };
      if ((await loadHome(home.id)) && !(await ask({
        title: "Replace this home?",
        body: "It's already on this device. Opening the PDF replaces it with what's in the file.",
        yes: "Replace it",
      }))) return;
      await saveHome(home);
      go(`/home/${home.id}`);
    } catch (err) {
      toast((err as Error).message, true);
    }
  };

  const remove = async (home: Home) => {
    if (!(await ask({
      title: "Delete this home?",
      body: `${home.address} and its photos will be deleted from this device. If you've kept the PDF, you can open it again later.`,
      yes: "Delete it",
    }))) return;
    await removeHome(home.id);
    setHomes((all) => all?.filter((h) => h.id !== home.id) ?? null);
  };

  if (!homes) return null;
  const opener = (
    <label className="button">
      <FolderOpenIcon size={18} />Open a report
      <input type="file" accept="application/pdf" onChange={(e) => { void open(e.target.files?.[0]); e.target.value = ""; }} />
    </label>
  );

  if (!homes.length)
    return (
      <section className="card blank">
        <svg viewBox="0 0 380 130" aria-hidden="true">
          <path d="M10 118H370M150 118V18H230V118M162 30H218V118" /><path className="lit" d="M210 76V84" />
          <path d="M262 118V84H306V118M262 94H306M278 84V118M306 118V98H338V118" />
          <path d="M52 118V92H96V118M52 100H96M74 92V118" />
        </svg>
        <h1>Got the keys? <span>Photograph it before the boxes come in.</span></h1>
        <p className="muted">Add the home you're moving into. If you made a report before, open its PDF to carry on.</p>
        <div className="row"><button className="primary" onClick={onStart}><PlusIcon size={18} weight="bold" />Add a home</button>{opener}</div>
      </section>
    );

  return (
    <>
      <div className="page-head">
        <h1>Your homes</h1>
        <div className="row">{opener}<button className="primary" onClick={onStart}><PlusIcon size={18} weight="bold" />Add a home</button></div>
      </div>
      <ul className="homes">
        {homes.map((home) => (
          <li key={home.id} className="card">
            <div className="card-head">
              <h2><Link to={`/home/${home.id}`}>{home.address || "No address"}</Link></h2>
              <button className="icon" aria-label={`Delete ${home.address}`} onClick={() => remove(home)}><TrashIcon size={18} /></button>
            </div>
            <Line home={home} phase="in" />
            <Line home={home} phase="out" />
          </li>
        ))}
      </ul>
      <p className="hint">Homes are kept in this browser only. Your sealed PDF is the copy to keep.</p>
    </>
  );
};
