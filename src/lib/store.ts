import { del, entries, get, set, update } from "idb-keyval";
import type { Home, Room } from "./types";

const key = (id: string) => `home:${id}`;

export const loadHome = (id: string) => get<Home>(key(id));

// the same home can be open in two tabs, so each save tells the others. a channel never hears itself
const channel = new BroadcastChannel("homes");
const tell = (id: string) => channel.postMessage(id);
export const onHomeChange = (id: string, heard: () => void) => {
  const listen = (e: MessageEvent) => { if (e.data === id) heard(); };
  channel.addEventListener("message", listen);
  return () => channel.removeEventListener("message", listen);
};

export const removeHome = (id: string) => del(key(id)).then(() => tell(id));
export const saveHome = (home: Home) => set(key(home.id), home).then(() => tell(home.id));

// edits what's saved, not the copy on screen, so a tab left open can't undo another tab's work.
// reading and writing happen in one step, so nothing can slip in between
export const editHome = async (id: string, edit: (home: Home) => Home): Promise<Home> => {
  let next: Home | undefined;
  await update<Home>(key(id), (home) => {
    if (!home) throw new Error("That home was deleted.");
    return (next = { ...edit(home), updatedAt: new Date().toISOString() });
  });
  tell(id);
  return next!;
};

export const listHomes = async () =>
  (await entries<string, Home>())
    .filter(([k]) => String(k).startsWith("home:"))
    .map(([, home]) => home)
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));

export const newRoom = (name: string): Room => ({
  id: crypto.randomUUID(),
  name,
  notes: { in: "", out: "" },
  photos: [],
});

export const newHome = (address: string, people: string, bedrooms: number): Home => ({
  id: crypto.randomUUID(),
  address,
  people,
  rooms: [
    "Entrance",
    bedrooms ? "Living room" : "Main room",
    "Kitchen",
    ...Array.from({ length: bedrooms }, (_, i) => (bedrooms === 1 ? "Bedroom" : `Bedroom ${i + 1}`)),
    "Bathroom",
    "Meters and keys",
  ].map(newRoom),
  updatedAt: new Date().toISOString(),
});
