import type { Payment } from "../../shared/types";

export type Phase = "in" | "out";

export interface Photo {
  id: string;
  phase: Phase;
  // a smaller copy for the report. the hash is of the original file
  image: Blob;
  hash: string;
  // the camera's own clock, as written in the photo: local time with no time zone
  takenAt: string | null;
  addedAt: string;
  // a move-out photo of the same view as this move-in one
  pairOf?: string;
}

export interface Room {
  id: string;
  name: string;
  notes: Record<Phase, string>;
  photos: Photo[];
}

export interface Home {
  id: string;
  address: string;
  people: string;
  rooms: Room[];
  payment?: Payment;
  // when each report was last sealed, and what was in it, to tell if it's changed since
  sealed?: Partial<Record<Phase, { at: string; contents: string }>>;
  updatedAt: string;
}

export const phaseName: Record<Phase, string> = { in: "Move-in", out: "Move-out" };

export const photosFor = (room: Room, phase: Phase) => room.photos.filter((p) => p.phase === phase);
export const countPhotos = (home: Home, phase: Phase) =>
  home.rooms.reduce((n, room) => n + photosFor(room, phase).length, 0);

// everything a report shows. the move-out one includes move-in, since it sits beside it
export const contentsOf = (home: Home, phase: Phase) =>
  JSON.stringify([
    home.address, home.people,
    home.rooms.map((r) => [
      r.name, r.notes.in, phase === "out" ? r.notes.out : "",
      r.photos.filter((p) => phase === "out" || p.phase === "in").map((p) => p.id),
    ]),
  ]);

export type SealState = "none" | "current" | "changed";
export const sealState = (home: Home, phase: Phase): SealState => {
  const seal = home.sealed?.[phase];
  return !seal ? "none" : seal.contents === contentsOf(home, phase) ? "current" : "changed";
};

// each row of the move-out report: a move-in photo beside the same view at move-out
export const pairs = (room: Room): [Photo | undefined, Photo | undefined][] => {
  const before = photosFor(room, "in");
  const after = photosFor(room, "out");
  const paired = before.map((b): [Photo, Photo | undefined] => [b, after.find((a) => a.pairOf === b.id)]);
  const used = new Set(paired.map(([, a]) => a?.id));
  return [...paired, ...after.filter((a) => !used.has(a.id)).map((a): [undefined, Photo] => [undefined, a])];
};
