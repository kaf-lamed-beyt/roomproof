import americaAfter from "../photos/america-after.jpg";
import americaBefore from "../photos/america-before.jpg";
import europeAfter from "../photos/europe-after.jpg";
import europeBefore from "../photos/europe-before.jpg";
import lagosAfter from "../photos/lagos-after.jpg";
import lagosBefore from "../photos/lagos-before.jpg";

// the room on the start page. each pair is rendered from one 3D scene and one camera, so the two
// line up exactly. `size`, `ring` and every `box` are in the same pixels, whatever size the file is
export interface ShowRoom {
  headline: string;
  before: string;
  after: string;
  size: [number, number];
  ring: [x: number, y: number];
  marks: { name: string; box: [x: number, y: number, w: number, h: number] }[];
}

const EUROPE: ShowRoom = {
  headline: "Same wall. Same stain.",
  before: europeBefore,
  after: europeAfter,
  size: [2400, 1600],
  ring: [2040, 1150],
  marks: [
    { name: "Stain by the radiator", box: [1690, 940, 660, 412] },
    { name: "Shelf and brackets", box: [1567, 544, 500, 312] },
    { name: "Radiator and sockets", box: [1270, 890, 560, 350] },
  ],
};

const AMERICA: ShowRoom = {
  headline: "Same floor. Same scuffs.",
  before: americaBefore,
  after: americaAfter,
  size: [2400, 1600],
  ring: [1707, 1335],
  marks: [
    { name: "Scuffed boards by the wall", box: [1414, 1152, 584, 365] },
    { name: "Window and blind", box: [563, 422, 796, 498] },
    { name: "Ceiling fan", box: [843, 0, 680, 425] },
  ],
};

const LAGOS: ShowRoom = {
  headline: "Same wall. Same stain.",
  before: lagosBefore,
  after: lagosAfter,
  size: [2400, 1600],
  ring: [2040, 1165],
  marks: [
    { name: "Damp stain on the wall", box: [1700, 940, 700, 438] },
    { name: "Cracked floor tile", box: [1130, 1250, 560, 350] },
    { name: "Window and burglar bars", box: [270, 440, 800, 500] },
  ],
};

// by country code. everyone else gets EUROPE
const BY_COUNTRY: Record<string, ShowRoom> = { US: AMERICA, CA: AMERICA, NG: LAGOS, GH: LAGOS };

export const roomFor = (country: string) => BY_COUNTRY[country] ?? EUROPE;
