import {
  CameraIcon, CaretRightIcon, DownloadSimpleIcon, ImagesIcon, PencilSimpleIcon, PlusIcon, SealCheckIcon, ShareFatIcon, TrashIcon,
} from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { addSeal } from "../shared/seal";
import type { Config } from "../shared/types";
import { Link } from "./app";
import { day } from "./homes";
import { ApiError, requestSeal } from "./lib/api";
import { photoTime, readPhoto, sha256 } from "./lib/photo";
import { editHome, loadHome, newRoom, onHomeChange } from "./lib/store";
import { contentsOf, countPhotos, pairs, phaseName, photosFor, sealState, type Home, type Phase, type Photo, type Room } from "./lib/types";
import { Pay } from "./pay";
import { ask, Dialog, toast } from "./ui";

const usePicture = (photo: Photo) => {
  const [url, setUrl] = useState("");
  useEffect(() => {
    const next = URL.createObjectURL(photo.image);
    setUrl(next);
    return () => URL.revokeObjectURL(next);
    // a photo never changes, but reading the home again makes a new copy of it. going by id stops it flickering
  }, [photo.id]);
  return url;
};

const Thumb = ({ photo, onOpen }: { photo: Photo; onOpen: () => void }) => {
  const url = usePicture(photo);
  return (
    <button className="thumb" onClick={onOpen} aria-label={`Open ${phaseName[photo.phase].toLowerCase()} photo. ${photoTime(photo)}`.trim()}>
      {url && <img src={url} alt="" />}
      {photo.takenAt && <span>{photo.takenAt}</span>}
    </button>
  );
};

const Viewer = ({ photo, onRemove, onClose }: { photo: Photo; onRemove: () => void; onClose: () => void }) => (
  <Dialog title={`${phaseName[photo.phase]} photo`} onClose={onClose}>
    <img className="full" src={usePicture(photo) || undefined} alt={`${phaseName[photo.phase]} photo`} />
    {photo.takenAt && <p className="muted">{photoTime(photo)}</p>}
    <button className="danger" onClick={onRemove}><TrashIcon size={18} />Remove photo</button>
  </Dialog>
);

// phones get the camera as well as the gallery. photos from the gallery keep their camera time
const AddPhotos = ({ label, many, onFiles }: { label: string; many?: boolean; onFiles: (files: File[]) => void }) => {
  const input = (camera: boolean) => (
    <input
      type="file" accept="image/*" multiple={many && !camera} {...(camera ? { capture: "environment" as const } : {})}
      onChange={(e) => { onFiles(Array.from(e.target.files ?? [])); e.target.value = ""; }}
    />
  );
  return (
    <div className="add">
      <label className="button camera"><CameraIcon size={18} />Take photo{input(true)}</label>
      <label className="button"><ImagesIcon size={18} />{label}{input(false)}</label>
    </div>
  );
};

const save = (file: File) => {
  const url = URL.createObjectURL(file);
  Object.assign(document.createElement("a"), { href: url, download: file.name }).click();
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
};

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

// what goes with a room, from both reports, since only one of them is on screen
const inside = (room: Room) =>
  (["in", "out"] as const).flatMap((p) => {
    const name = phaseName[p].toLowerCase();
    const n = photosFor(room, p).length;
    return [...(n ? [`${n} ${name} ${n === 1 ? "photo" : "photos"}`] : []), ...(room.notes[p].trim() ? [`your ${name} notes`] : [])];
  });

type Busy = "" | "photos" | "draft" | "sealing";

export const HomePage = ({ id, config }: { id: string; config: Config | null }) => {
  const [home, setHome] = useState<Home | null | undefined>();
  const [phase, setPhase] = useState<Phase>("in");
  const [busy, setBusy] = useState<Busy>("");
  const [viewing, setViewing] = useState<{ roomId: string; photo: Photo } | null>(null);
  const [dialog, setDialog] = useState<"" | "pay" | "details" | "sealed">("");
  // the payment that was turned down, if any. a new one, even from another tab, is worth trying
  const [refused, setRefused] = useState<string>();
  const [sealedFile, setSealedFile] = useState<File | null>(null);
  // photos take a moment to read, so edits always start from the newest copy
  const latest = useRef<Home | null>(null);
  const saving = useRef<Promise<void>>(Promise.resolve());
  // edits that are on screen but not saved yet
  const unsaved = useRef<((home: Home) => Home)[]>([]);

  useEffect(() => {
    loadHome(id).then((found) => {
      latest.current = found ?? null;
      setHome(found ?? null);
      if (found && countPhotos(found, "out")) setPhase("out");
    }, () => setHome(null));
  }, [id]);

  // the whole page takes the report's colour, so it's always clear which one you're filling in
  useEffect(() => {
    if (home) document.body.dataset.phase = phase;
    return () => void delete document.body.dataset.phase;
  }, [phase, Boolean(home)]);

  const show = (next: Home | null) => {
    latest.current = next;
    setHome(next);
  };
  // saves any waiting edits on top of what's stored, then shows the result, so changes from another tab
  // come in too. edits that fail to save stay waiting and go in with the next one
  const sync = () => {
    saving.current = saving.current.then(async () => {
      const edits = [...unsaved.current];
      const apply = (home: Home) => unsaved.current.reduce((h, edit) => edit(h), home);
      try {
        const stored = edits.length ? await editHome(id, (h) => edits.reduce((all, edit) => edit(all), h)) : await loadHome(id);
        unsaved.current = unsaved.current.slice(edits.length);
        show(stored ? apply(stored) : null);
      } catch {
        // another tab may have deleted it
        if ((await loadHome(id).catch(() => latest.current)) === undefined) return show(null);
        if (edits.length) toast("This device is out of space, so your last change wasn't saved. Free some space, then try again.", true);
      }
    });
  };
  const change = (edit: (home: Home) => Home) => {
    if (!latest.current) return;
    show(edit(latest.current));
    unsaved.current.push(edit);
    sync();
  };

  useEffect(() => {
    // a browser can pause a tab in the background, so look again on the way back
    const back = () => { if (document.visibilityState === "visible" && latest.current) sync(); };
    const stop = onHomeChange(id, () => { if (latest.current) sync(); });
    document.addEventListener("visibilitychange", back);
    addEventListener("pageshow", back);
    return () => {
      stop();
      document.removeEventListener("visibilitychange", back);
      removeEventListener("pageshow", back);
    };
  }, [id]);
  const changeRoom = (roomId: string, edit: (room: Room) => Room) =>
    change((h) => ({ ...h, rooms: h.rooms.map((r) => (r.id === roomId ? edit(r) : r)) }));

  const addPhotos = async (roomId: string, files: File[], pairOf?: string) => {
    if (!files.length) return;
    setBusy("photos");
    for (const file of files) {
      try {
        const photo = await readPhoto(file, phase, pairOf);
        if (!latest.current?.rooms.some((r) => r.id === roomId)) throw new Error("That room was removed, so the photo wasn't added.");
        changeRoom(roomId, (r) => ({ ...r, photos: [...r.photos, photo] }));
      } catch (err) {
        toast((err as Error).message, true);
      }
    }
    setBusy("");
  };

  const removeRoom = async (room: Room) => {
    const lost = inside(room);
    if (lost.length && !(await ask({
      title: `Remove ${room.name || "this room"}?`,
      body: `It goes from both reports, with ${list(lost)}. You can't undo this.`,
      yes: "Remove room",
    }))) return;
    change((h) => ({ ...h, rooms: h.rooms.filter((r) => r.id !== room.id) }));
  };

  const removePhoto = async (roomId: string, photo: Photo) => {
    if (!(await ask({
      title: `Remove this ${phaseName[photo.phase].toLowerCase()} photo?`,
      body: photo.phase === "in" ? "It goes from both reports. You can't undo this." : "You can't undo this.",
      yes: "Remove photo",
    }))) return;
    changeRoom(roomId, (r) => ({ ...r, photos: r.photos.filter((p) => p.id !== photo.id) }));
    setViewing(null);
  };

  if (home === undefined) return null;
  if (home === null)
    return (
      <section className="card blank">
        <h1>This home isn't here. <span>It's on the device you made it on.</span></h1>
        <p className="muted">Homes are kept in the browser they were made in. If you have the PDF, open it from your homes to carry on.</p>
        <Link to="/homes" className="button primary">Go to my homes</Link>
      </section>
    );

  const name = phaseName[phase].toLowerCase();
  const count = countPhotos(home, phase);
  const done = home.rooms.filter((r) => photosFor(r, phase).length).length;
  const state = sealState(home, phase);
  const next = home.rooms.find((r) => !photosFor(r, phase).length);
  const paid = home.payment && home.payment !== refused;
  const canSeal = Boolean(paid || config?.canPay);

  // the pdf code is big, so it only loads when someone makes or opens a report
  const report = async (from: Home, draft: boolean) => (await import("./lib/pdf")).buildReport(from, phase, draft, `${location.origin}/check`);
  const file = (bytes: Uint8Array, draft: boolean) =>
    new File([new Uint8Array(bytes)], `${name}-report${draft ? "-draft" : ""}.pdf`, { type: "application/pdf" });

  const run = async (what: Busy, work: () => Promise<void>) => {
    setBusy(what);
    try {
      await work();
    } catch (err) {
      toast((err as Error).message, true);
    }
    setBusy("");
  };

  const draft = () => run("draft", async () => save(file(await report(latest.current!, true), true)));
  const seal = () => run("sealing", async () => {
    // another tab can change the home while this runs, so stick to one copy
    const from = latest.current!;
    const pdf = await report(from, false);
    const contents = contentsOf(from, phase);
    try {
      const proof = await requestSeal({ homeId: id, payment: from.payment!, hash: await sha256(new Uint8Array(pdf)) });
      const sealed = file(addSeal(pdf, proof), false);
      change((h) => ({ ...h, sealed: { ...h.sealed, [phase]: { at: proof.sealedAt, contents } } }));
      setSealedFile(sealed);
      setDialog("sealed");
      save(sealed);
    } catch (err) {
      // refunded, failed, or not found, so offer payment again. the old payment stays on
      // the home until a new one replaces it, in case Polar got it wrong
      if (err instanceof ApiError && err.status === 402) setRefused(from.payment);
      throw err;
    }
  });
  const share = () => navigator.share({ files: [sealedFile!], title: `${phaseName[phase]} report` }).catch(() => {});

  const [headline, detail] =
    state === "current" ? [`Sealed ${day(home.sealed![phase]!.at)}`, "Keep the PDF and your original photos."]
    : !count ? [phase === "in" ? "Start at the front door" : "Take the same photos again", phase === "in" ? "Get walls, floors, windows and anything already damaged." : "Each move-in photo is waiting for its match."]
    : state === "changed" ? ["Changed since it was sealed", "Seal it again so the PDF matches."]
    : next ? [`Next: ${next.name || "the next room"}`, `${home.rooms.length - done} of ${home.rooms.length} rooms have no photos yet.`]
    : ["Ready to seal", `${count} ${count === 1 ? "photo" : "photos"} across ${done} ${done === 1 ? "room" : "rooms"}.`];

  return (
    <div className="home">
      <div className="page-head">
        <div>
          <h1>{home.address || "No address"}</h1>
          {home.people && <p className="muted">{home.people}</p>}
        </div>
        <button onClick={() => setDialog("details")}><PencilSimpleIcon size={18} />Edit details</button>
      </div>

      <div className="toggle" data-on={phase} role="group" aria-label="Which report">
        {(["in", "out"] as const).map((p) => (
          <button key={p} aria-pressed={phase === p} onClick={() => setPhase(p)}><i className={`dot ${p}`} />{phaseName[p]}</button>
        ))}
      </div>

      <div className="columns">
        <aside className="card status">
          <div>
            <h2>{headline}</h2>
            <p className="muted">{busy === "photos" ? "Reading your photos…" : detail}</p>
          </div>
          <div className="bar" role="img" aria-label={`${done} of ${home.rooms.length} rooms have photos`}>
            {home.rooms.map((r) => <i key={r.id} className={photosFor(r, phase).length ? phase : ""} />)}
          </div>
          <div className="actions">
            <button
              className="primary big" disabled={!count || !!busy || !canSeal || state === "current"}
              onClick={paid ? seal : () => setDialog("pay")}
            >
              <SealCheckIcon size={20} weight="fill" />
              {busy === "sealing" ? "Sealing…" : state === "current" ? "Sealed" : "Seal report"}
            </button>
            <button disabled={!count || !!busy} onClick={draft}><DownloadSimpleIcon size={18} />{busy === "draft" ? "Making it…" : "Free draft"}</button>
          </div>
          {!count && <p className="hint">Add your first {name} photo to make a free draft{config?.canPay === false ? "" : " or seal the report"}.</p>}
          <p className="hint">Saved in this browser only.{count > 0 && " Download your PDF and email it to yourself."}</p>
          <p className="hint">
            {paid ? "This home is paid for. Seal as often as you need."
              : config && !config.canPay ? "Sealing isn't switched on yet. You can still download a draft."
              : `${config?.price ?? "Paying"} once covers both reports for this home.`}
          </p>
        </aside>

        <div className="rooms">
          {home.rooms.map((room) => {
            const photos = photosFor(room, phase);
            return (
              <section
                key={room.id} className="card room"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => { e.preventDefault(); void addPhotos(room.id, Array.from(e.dataTransfer.files)); }}
              >
                <div className="card-head">
                  <input aria-label="Room name" value={room.name} onChange={(e) => changeRoom(room.id, (r) => ({ ...r, name: e.target.value }))} />
                  <span className="muted">{photos.length || "No"} {photos.length === 1 ? "photo" : "photos"}</span>
                  <button className="icon" aria-label={`Remove ${room.name}`} onClick={() => removeRoom(room)}><TrashIcon size={18} /></button>
                </div>
                {phase === "out" && room.notes.in && <p className="earlier"><i className="dot in" /><span>{room.notes.in}</span></p>}
                {phase === "in" ? (
                  photos.length > 0 && <div className="thumbs">{photos.map((p) => <Thumb key={p.id} photo={p} onOpen={() => setViewing({ roomId: room.id, photo: p })} />)}</div>
                ) : (
                  pairs(room).map(([before, after]) => (
                    <div className="pair" key={(before ?? after)!.id}>
                      {before ? <Thumb photo={before} onOpen={() => setViewing({ roomId: room.id, photo: before })} /> : <p className="none">New at move-out</p>}
                      <CaretRightIcon size={16} aria-hidden="true" />
                      {after ? <Thumb photo={after} onOpen={() => setViewing({ roomId: room.id, photo: after })} />
                        : <div className="none"><AddPhotos label="Same view" onFiles={(f) => addPhotos(room.id, f, before!.id)} /></div>}
                    </div>
                  ))
                )}
                <textarea
                  aria-label={`Notes for ${room.name}`} rows={1} value={room.notes[phase]}
                  placeholder={phase === "in" ? "Anything marked, broken or missing?" : "Anything different from move-in?"}
                  onChange={(e) => changeRoom(room.id, (r) => ({ ...r, notes: { ...r.notes, [phase]: e.target.value } }))}
                />
                <AddPhotos many label={phase === "out" ? "Add other photos" : "Add photos"} onFiles={(f) => addPhotos(room.id, f)} />
              </section>
            );
          })}
          <button className="new-room" onClick={() => { const room = newRoom("New room"); change((h) => ({ ...h, rooms: [...h.rooms, room] })); }}><PlusIcon size={18} />Add a room</button>
        </div>
      </div>

      {viewing && (
        <Viewer
          photo={viewing.photo} onClose={() => setViewing(null)}
          onRemove={() => removePhoto(viewing.roomId, viewing.photo)}
        />
      )}
      {dialog === "pay" && config && <Pay homeId={id} address={home.address} config={config} saved={() => saving.current} onClose={() => setDialog("")} />}
      {dialog === "details" && (
        <Dialog title="Edit details" onClose={() => setDialog("")}>
          <div className="fields">
            <label>Address<input value={home.address} onChange={(e) => change((h) => ({ ...h, address: e.target.value }))} /></label>
            <label>You and your landlord<input value={home.people} onChange={(e) => change((h) => ({ ...h, people: e.target.value }))} /></label>
            <button className="primary big" onClick={() => setDialog("")}>Done</button>
          </div>
        </Dialog>
      )}
      {dialog === "sealed" && sealedFile && (
        <Dialog title={`Your ${name} report is sealed`} onClose={() => setDialog("")}>
          <p className="muted">
            {phase === "in"
              ? "It's in your downloads. Send it to your landlord today and ask them to reply, so nobody can say later that they never saw it."
              : "It's in your downloads. Send it to your landlord with your request for the deposit."}
          </p>
          <div className="dialog-actions">
            {navigator.canShare?.({ files: [sealedFile] }) && <button className="primary" onClick={share}><ShareFatIcon size={18} />Send it</button>}
            <button onClick={() => save(sealedFile)}><DownloadSimpleIcon size={18} />Download again</button>
          </div>
        </Dialog>
      )}
    </div>
  );
};
