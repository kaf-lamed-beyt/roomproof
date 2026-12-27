import { del, entries, get, set } from "idb-keyval";
import type { Home, Room } from "./types";

const key = (id: string) => `home:${id}`;

export const loadHome = (id: string) => get<Home>(key(id));
export const removeHome = (id: string) => del(key(id));
export const saveHome = (home: Home) => set(key(home.id), home);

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
