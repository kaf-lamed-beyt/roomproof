import fontkit from "@pdf-lib/fontkit";
import {
  appendBezierCurve, clip, closePath, decodePDFRawStream, degrees, endPath, lineTo, moveTo, PDFDocument, PDFName,
  PDFRawStream, PDFRef, PDFString, popGraphicsState, pushGraphicsState, rgb,
  type PDFFont, type PDFImage, type PDFPage,
} from "pdf-lib";
import { encode } from "uqr";
import { BRAND } from "../../shared/brand";
import sansUrl from "../fonts/geist.ttf";
import boldUrl from "../fonts/geist-semibold.ttf";
import serifUrl from "../fonts/newsreader.ttf";
import { pairs, phaseName, photosFor, type Home, type Phase, type Photo, type Room } from "./types";

// set in vite.config.ts
declare const __TEST_SITE__: boolean;

const W = 595;
const H = 842;
const M = 44;
const GAP = 15;
const COL = (W - 2 * M - GAP) / 2;
const TALL = 270; // the tallest a photo gets, for ones taken upright
const COVER = 430;

// the site's colours
const INK = rgb(0.114, 0.11, 0.102);
const SOFT = rgb(0.4, 0.384, 0.361);
const EMPTY = rgb(0.965, 0.965, 0.957);
const WHITE = rgb(1, 1, 1);
const PINE = rgb(0.122, 0.29, 0.227);
const MIST = rgb(0.78, 0.85, 0.81);
const RED = rgb(0.702, 0.149, 0.118);
const DOT = { in: rgb(0.851, 0.588, 0.184), out: rgb(0.42, 0.561, 0.682) };

const TITLE = { in: "How I found it.", out: "How I left it." };
const MOVED = { in: "Moved in", out: "Moved out" };

const DATA = PDFName.of("ConditionReportData");

type StoredPhoto = Omit<Photo, "image"> & { object: number };
type StoredHome = Omit<Home, "rooms"> & {
  phase: Phase;
  rooms: (Omit<Room, "photos"> & { photos: StoredPhoto[] })[] };

type Face = "sans" | "bold" | "serif";
type Style = { face?: Face; color?: typeof INK };
const CSS: Record<Face, string> = {
  sans: "400 $ 'Geist Variable', sans-serif", bold: "600 $ 'Geist Variable', sans-serif", serif: "430 $ 'Newsreader Variable', serif" };

// "2026-01-04 10:12" as "4 January 2026, 10:12"
const niceDate = (text: string) => {
  const [day, time] = text.split(" ");
  const date = new Date(`${day}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return text;
  const long = date.toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });
  return time ? `${long}, ${time}` : long;
};

const some = (n: number, one: string) => `${n} ${one}${n === 1 ? "" : "s"}`;

// a rounded rectangle, measured down from its top left corner
const roundPath = (w: number, h: number, r: number) =>
  `M${r} 0H${w - r}Q${w} 0 ${w} ${r}V${h - r}Q${w} ${h} ${w - r} ${h}H${r}Q0 ${h} 0 ${h - r}V${r}Q0 0 ${r} 0Z`;

class Writer {
  page!: PDFPage;
  y = 0;
  private known = new Map<Face, Set<number>>();
  constructor(public doc: PDFDocument, private fonts: Record<Face, PDFFont>) {
    for (const face of ["sans", "bold", "serif"] as const) this.known.set(face, new Set(fonts[face].getCharacterSet()));
    this.addPage();
  }

  addPage() {
    this.page = this.doc.addPage([W, H]);
    this.y = H - 56;
  }

  room(height: number) {
    if (this.y - height < 56) this.addPage();
  }

  private covers(text: string, face: Face) {
    const known = this.known.get(face)!;
    return [...text].every((char) => known.has(char.codePointAt(0)!));
  }

  // the fonts cover Latin letters. any other script is drawn by the browser, which has the
  // fonts for it, and goes in as a picture
  async line(text: string, x: number, y: number, size: number, o: Style = {}) {
    if (!text) return;
    const face = o.face ?? "sans";
    const color = o.color ?? INK;
    if (this.covers(text, face)) {
      this.page.drawText(text, { x, y, size, font: this.fonts[face], color });
      return;
    }
    const k = 4;
    const canvas = document.createElement("canvas");
    let ctx = canvas.getContext("2d")!;
    const css = CSS[face].replace("$", `${size * k}px`);
    ctx.font = css;
    canvas.width = Math.ceil(ctx.measureText(text).width) + k * 2;
    canvas.height = Math.ceil(size * k * 1.6);
    ctx = canvas.getContext("2d")!;
    ctx.font = css;
    ctx.fillStyle = `rgb(${[color.red, color.green, color.blue].map((v) => Math.round(v * 255)).join(",")})`;
    ctx.fillText(text, 0, size * k * 1.15);
    const image = await this.doc.embedPng(canvas.toDataURL("image/png"));
    this.page.drawImage(image, { x, y: y - size * 0.45, width: canvas.width / k, height: canvas.height / k });
  }

  width(text: string, size: number, face: Face = "sans") {
    if (this.covers(text, face)) return this.fonts[face].widthOfTextAtSize(text, size);
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.font = CSS[face].replace("$", `${size}px`);
    return ctx.measureText(text).width;
  }

  wrap(text: string, max: number, size: number, face?: Face) {
    const out: string[] = [];
    for (const para of text.replace(/\t/g, " ").split(/\r?\n/)) {
      let line = "";
      for (const word of para.split(/(?<= )/)) {
        if (this.width(line + word.trimEnd(), size, face) <= max) {
          line += word;
          continue;
        }
        if (line) out.push(line.trimEnd());
        line = "";
        // long words, and scripts written without spaces, break anywhere
        for (const char of word) {
          if (line && this.width(line + char, size, face) > max) {
            out.push(line);
            line = "";
          }
          line += char;
        }
      }
      out.push(line.trimEnd());
    }
    return out;
  }

  async text(text: string, size: number, o: Style & { x?: number; max?: number; lead?: number; gap?: number } = {}) {
    const lead = o.lead ?? 1.45;
    for (const line of this.wrap(text, o.max ?? W - 2 * M, size, o.face)) {
      this.room(size * lead);
      this.y -= size;
      await this.line(line, o.x ?? M, this.y, size, o);
      this.y -= size * (lead - 1);
    }
    this.y -= o.gap ?? 0;
  }

  // `top` is the top edge. a photo is never cropped except on the cover
  picture(image: PDFImage, x: number, top: number, w: number, h: number, r: number) {
    const scale = Math.max(w / image.width, h / image.height);
    const iw = image.width * scale, ih = image.height * scale, b = top - h, k = r * 0.45;
    this.page.pushOperators(
      pushGraphicsState(), moveTo(x + r, top), lineTo(x + w - r, top), appendBezierCurve(x + w - k, top, x + w, top - k, x + w, top - r),
      lineTo(x + w, b + r), appendBezierCurve(x + w, b + k, x + w - k, b, x + w - r, b), lineTo(x + r, b),
      appendBezierCurve(x + k, b, x, b + k, x, b + r), lineTo(x, top - r), appendBezierCurve(x, top - k, x + k, top, x + r, top),
      closePath(), clip(), endPath(),
    );
    this.page.drawImage(image, { x: x + (w - iw) / 2, y: b + (h - ih) / 2, width: iw, height: ih });
    this.page.pushOperators(popGraphicsState());
  }

  box(x: number, top: number, w: number, h: number, r: number, color: typeof INK) {
    this.page.drawSvgPath(roundPath(w, h, r), { x, y: top, color });
  }

  async tag(phase: Phase, x: number, y: number, size = 9.5) {
    this.page.drawCircle({ x: x + 3.2, y: y + size * 0.35, size: 3.2, color: DOT[phase] });
    await this.line(MOVED[phase], x + 11, y, size, { face: "bold" });
  }

  async brand(x: number, y: number) {
    this.box(x, y + 13, 18, 18, 4.5, PINE);
    this.page.drawRectangle({ x: x + 4.5, y: y - 0.5, width: 4.5, height: 9, color: WHITE });
    this.page.drawRectangle({ x: x + 9, y: y - 0.5, width: 4.5, height: 9, color: WHITE, opacity: 0.38 });
    this.page.drawLine({ start: { x: x + 9, y: y - 2.2 }, end: { x: x + 9, y: y + 10.2 }, thickness: 1.1, color: WHITE });
    await this.line(BRAND, x + 25, y + 0.7, 11, { face: "bold" });
  }

  // a square code on white, linked for anyone reading it on the phone they'd scan with
  code(url: string, x: number, top: number, size: number) {
    this.box(x, top, size, size, 8, WHITE);
    const { data, size: n } = encode(url, { border: 0 });
    const pad = 10, cell = (size - pad * 2) / n;
    const path = data.flatMap((row, r) => row.map((on, c) => (on ? `M${c} ${r}h1v1h-1z` : ""))).join("");
    this.page.drawSvgPath(path, { x: x + pad, y: top - pad, scale: cell, color: INK });
    this.link(url, x, top - size, size, size);
  }

  link(url: string, x: number, y: number, w: number, h: number) {
    this.page.node.addAnnot(this.doc.context.register(this.doc.context.obj({
      Type: "Annot", Subtype: "Link", Rect: [x, y, x + w, y + h], Border: [0, 0, 0],
      A: { Type: "Action", S: "URI", URI: PDFString.of(url) },
    })));
  }

  async finish(label: string, draft: boolean) {
    const pages = this.doc.getPages();
    for (const [i, page] of pages.entries()) {
      this.page = page;
      if (i) {
        const right = `${i + 1} of ${pages.length}`;
        await this.line(this.wrap(label, W - 2 * M - 60, 8)[0], M, 28, 8, { color: SOFT });
        await this.line(right, W - M - this.width(right, 8), 28, 8, { color: SOFT });
      }
      if (__TEST_SITE__)
        for (let y = 40; y < H; y += 150)
          page.drawText("Test site, not a report", { x: 30, y, size: 58, font: this.fonts.bold, color: RED, opacity: 0.6, rotate: degrees(14) });
      else if (draft) page.drawText("Draft", { x: 118, y: 268, size: 190, font: this.fonts.serif, color: RED, opacity: 0.3, rotate: degrees(24) });
    }
  }
}

const twos = (photos: Photo[]) =>
  photos.flatMap((p, i): [Photo, Photo | undefined][] => (i % 2 ? [] : [[p, photos[i + 1]]]));

// the test site's reports are useless on purpose. a photo is cut to a few dots before it goes in,
// so there's nothing sharper in the file to pull out
const dots = async (image: Blob) => {
  const bitmap = await createImageBitmap(image);
  const canvas = document.createElement("canvas");
  canvas.width = 12;
  canvas.height = Math.max(1, Math.round((12 * bitmap.height) / bitmap.width));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  return new Promise<Blob>((done) => canvas.toBlob((blob) => done(blob!), "image/jpeg", 0.6));
};

const load = async (url: string) => (await fetch(url)).arrayBuffer();

export const buildReport = async (home: Home, phase: Phase, draft: boolean, checkUrl: string) => {
  const [doc, ...files] = await Promise.all([PDFDocument.create(), load(sansUrl), load(boldUrl), load(serifUrl)]);
  doc.registerFontkit(fontkit);
  doc.setTitle(`${phaseName[phase]} condition report`);
  doc.setCreator(BRAND);
  const [sans, bold, serif] = await Promise.all(files.map((file) => doc.embedFont(file)));
  const w = new Writer(doc, { sans, bold, serif });

  const images = new Map<string, PDFImage>();
  const embed = async (photo: Photo) => {
    let image = images.get(photo.id);
    if (!image) images.set(photo.id, (image = await doc.embedJpg(await (__TEST_SITE__ ? await dots(photo.image) : photo.image).arrayBuffer())));
    return image;
  };
  const rooms = home.rooms
    .map((room) => ({
      ...room,
      photos: phase === "in" ? photosFor(room, "in") : room.photos,
    }))
    .filter((r) => r.photos.length || r.notes.in.trim() || (phase === "out" && r.notes.out.trim()));
  const count = rooms.reduce((n, r) => n + r.photos.length, 0);

  // the cover: the first photo, or the first matching two at move-out
  await w.brand(M, H - 45);
  const kind = `${phaseName[phase]} report`;
  await w.line(kind, W - M - w.width(kind, 10), H - 44, 10, { color: SOFT });
  const first = rooms.flatMap((r) => (phase === "in" ? twos(r.photos) : pairs(r)));
  const [left, right] = first.find(([a, b]) => phase === "out" && a && b) ?? [first.flat().find(Boolean), undefined];
  w.y = H - 72;
  if (left) {
    if (right) {
      const half = (W - 3) / 2;
      w.picture(await embed(left), 0, w.y, half, COVER, 0);
      w.picture(await embed(right), half + 3, w.y, half, COVER, 0);
      for (const [i, p] of (["in", "out"] as const).entries()) {
        const x = i * (half + 3) + (i ? 16 : M);
        w.box(x, w.y - COVER + 42, w.width(MOVED[p], 9.5, "bold") + 31, 26, 13, WHITE);
        await w.tag(p, x + 10, w.y - COVER + 25.8);
      }
    } else w.picture(await embed(left), 0, w.y, W, COVER, 0);
    w.y -= COVER + 40;
  } else w.y -= 60;
  await w.text(TITLE[phase], 54, { face: "serif", lead: 1.1, gap: 16 });
  await w.text(home.address, 15, { face: "bold", gap: 3 });
  if (home.people.trim()) await w.text(home.people.trim(), 11, { color: SOFT });
  const made = niceDate(new Date().toISOString().slice(0, 10));
  await w.text(`${made}. ${some(rooms.length, "room")}, ${some(count, "photo")}.`, 11, { color: SOFT });

  const measure = (image: PDFImage) => {
    const scale = Math.min(COL / image.width, TALL / image.height);
    return { width: image.width * scale, height: image.height * scale };
  };

  if (rooms.length) w.addPage();
  for (const [i, room] of rooms.entries()) {
    const rows = await Promise.all((phase === "in" ? twos(room.photos) : pairs(room)).map(async (row) => {
      const cells = [];
      for (const photo of row) cells.push(photo && { photo, image: await embed(photo) });
      return { cells, height: Math.max(...cells.map((c) => (c ? measure(c.image).height : 0))) };
    }));
    // a room starts on a new page unless its heading, a note and its first photos fit on this one
    if (i) w.y -= 26;
    w.room(110 + (rows[0]?.height ?? 0));
    await w.text(room.name || "Unnamed room", 28, { face: "serif", lead: 1.15, gap: 8 });
    const note = (p: Phase) => room.notes[p].trim();
    if (phase === "in") {
      if (note("in")) await w.text(note("in"), 10.5, { max: 400, gap: 12 });
    } else {
      // short notes sit above their own photos. long ones take the full width, one after the other
      const sides = (["in", "out"] as const).map((p) => ({ p, lines: note(p) ? w.wrap(note(p), COL - 8, 10) : [] }));
      const long = sides.some(({ lines }) => lines.length > 10);
      w.y -= 10;
      if (long) {
        for (const { p } of sides) {
          if (!note(p)) continue;
          w.room(40);
          await w.tag(p, M, w.y);
          w.y -= 8;
          await w.text(note(p), 10, { color: SOFT, gap: 12 });
        }
        w.room(20 + (rows[0]?.height ?? 0));
        w.y -= 4;
      }
      const top = w.y;
      for (const [n, { p, lines }] of sides.entries()) {
        const x = M + n * (COL + GAP);
        await w.tag(p, x, top);
        if (!long) for (const [j, line] of lines.entries()) await w.line(line, x, top - 18 - j * 14, 10, { color: SOFT });
      }
      w.y = top - 12 - (long ? 0 : Math.max(...sides.map(({ lines }) => lines.length)) * 14 + (sides.some(({ lines }) => lines.length) ? 4 : 0));
    }
    for (const { cells, height } of rows) {
      w.room(height + 20);
      for (const [n, cell] of cells.entries()) {
        const x = M + n * (COL + GAP);
        if (cell) {
          const size = measure(cell.image);
          w.picture(cell.image, x, w.y, size.width, size.height, 6);
          if (cell.photo.takenAt) await w.line(niceDate(cell.photo.takenAt), x, w.y - height - 13, 8.5, { color: SOFT });
        } else if (phase === "out") {
          w.box(x, w.y, COL, height, 6, EMPTY);
          await w.line(n ? "No move-out photo of this" : "No move-in photo of this", x + 14, w.y - 24, 9.5, { color: SOFT });
        }
      }
      w.y -= height + 32;
    }
  }

  // signatures and the seal stay together on one page
  w.y -= 20;
  w.room(330);
  await w.text("Signed", 28, { face: "serif", lead: 1.15, gap: 4 });
  await w.text("We agree this is how the home looked on the day.", 10.5, { color: SOFT, gap: 52 });
  for (const [i, who] of ["Tenant, name and date", "Landlord or agent, name and date"].entries()) {
    const x = M + i * (COL + GAP);
    w.page.drawLine({ start: { x, y: w.y }, end: { x: x + COL, y: w.y }, thickness: 0.8, color: INK });
    await w.line(who, x, w.y - 14, 8.5, { color: SOFT });
  }
  w.y -= 46;

  const url = draft ? new URL("/", checkUrl).href : checkUrl;
  const top = w.y, tall = 168, size = 124;
  w.box(M, top, W - 2 * M, tall, 14, PINE);
  const say = draft
    ? ["This is a draft.", "It has no seal yet, so a landlord can’t tell whether it’s been changed. Scan to finish it on the site."]
    : ["Is this the original?", "Scan the code, then choose this PDF. You’ll see when it was sealed and whether anything has changed since."];
  w.y = top - 28;
  await w.text(say[0], 26, { face: "serif", color: WHITE, x: M + 24, max: 310, lead: 1.15, gap: 8 });
  await w.text(say[1], 10.5, { color: MIST, x: M + 24, max: 290, gap: 8 });
  const shown = url.replace(/^https?:\/\//, "").replace(/\/$/, "");
  await w.line(shown, M + 24, top - tall + 24, 10.5, { face: "bold", color: WHITE });
  w.link(url, M + 24, top - tall + 20, w.width(shown, 10.5, "bold"), 14);
  w.y = top - tall - 20;
  await w.text(
    `${draft ? "" : "A seal doesn’t say who took the photos or when. "}Times under the photos come from the camera. Keep your original photos too.`,
    8.5, { color: SOFT },
  );
  await w.finish(`${home.address.replace(/\s+/g, " ")}. ${kind}.`, draft);
  // last, so the draft stamp never covers it. finish() ends on this page
  w.code(url, W - M - 22 - size, top - 22, size);

  // the file can be opened again on the site, so it's the only thing anyone has to keep
  const stored: StoredHome = {
    ...home,
    phase,
    rooms: rooms.map((room) => ({
      ...room,
      notes: phase === "in" ? { in: room.notes.in, out: "" } : room.notes,
      photos: room.photos.map(({ image: _image, ...photo }) => ({ ...photo, object: images.get(photo.id)!.ref.objectNumber })),
    })),
  };
  doc.catalog.set(DATA, doc.context.register(doc.context.flateStream(new TextEncoder().encode(JSON.stringify(stored)))));
  return new Uint8Array(await doc.save());
};

export const openReport = async (bytes: Uint8Array): Promise<{ home: Home; phase: Phase }> => {
  const fail = () => new Error(`That PDF wasn't made with ${BRAND}, or it was changed by another app.`);
  let doc: PDFDocument;
  try {
    doc = await PDFDocument.load(bytes, { updateMetadata: false });
  } catch {
    throw fail();
  }
  const data = doc.catalog.lookup(DATA);
  if (!(data instanceof PDFRawStream)) throw fail();
  try {
    const { rooms, phase, ...home } = JSON.parse(new TextDecoder().decode(decodePDFRawStream(data).decode())) as StoredHome;
    const opened: Home = {
      ...home,
      updatedAt: new Date().toISOString(),
      rooms: rooms.map((room) => ({
        ...room,
        photos: room.photos.map(({ object, ...photo }) => {
          const image = doc.context.lookup(PDFRef.of(object));
          if (!(image instanceof PDFRawStream)) throw fail();
          return { ...photo, image: new Blob([new Uint8Array(image.contents)], { type: "image/jpeg" }) };
        }),
      })),
    };
    return { home: opened, phase };
  } catch {
    throw fail();
  }
};
