import {
  decodePDFRawStream, degrees, PDFDocument, PDFName, PDFRawStream, PDFRef, rgb, StandardFonts,
  type PDFFont, type PDFImage, type PDFPage,
} from "pdf-lib";
import { photoTime } from "./photo";
import { BRAND } from "../../shared/brand";
import { pairs, phaseName, photosFor, type Home, type Phase, type Photo, type Room } from "./types";

const W = 595;
const H = 842;
const M = 40;
const GAP = 15;
const COL = (W - 2 * M - GAP) / 2;
const BOX = 178;
const ROW = BOX + 34;

const INK = rgb(0.114, 0.11, 0.102);
const SOFT = rgb(0.4, 0.384, 0.361);
const LINE = rgb(0.86, 0.85, 0.83);
const SHEET = { in: rgb(0.953, 0.875, 0.725), out: rgb(0.8, 0.859, 0.906) };

const DATA = PDFName.of("ConditionReportData");

type StoredPhoto = Omit<Photo, "image"> & { object: number };
type StoredHome = Omit<Home, "rooms"> & {
  phase: Phase;
  rooms: (Omit<Room, "photos"> & { photos: StoredPhoto[] })[] };

class Writer {
  page!: PDFPage;
  y = 0;
  constructor(public doc: PDFDocument, public font: PDFFont, public bold: PDFFont, private draft: boolean) {
    this.addPage();
  }

  addPage() {
    this.page = this.doc.addPage([W, H]);
    this.y = H - M;
  }

  room(height: number) {
    if (this.y - height < M + 14) this.addPage();
  }

  private encodable(text: string, font: PDFFont) {
    try {
      font.encodeText(text);
      return true;
    } catch {
      return false;
    }
  }

  // Helvetica only covers Western European letters. any other script is drawn by the
  // browser, which has the fonts for it, and goes in as a picture
  async line(text: string, x: number, y: number, size: number, o: { bold?: boolean; color?: typeof INK } = {}) {
    if (!text) return;
    const font = o.bold ? this.bold : this.font;
    const color = o.color ?? INK;
    if (this.encodable(text, font)) {
      this.page.drawText(text, { x, y, size, font, color });
      return;
    }
    const k = 4;
    const canvas = document.createElement("canvas");
    let ctx = canvas.getContext("2d")!;
    const face = `${o.bold ? "700 " : ""}${size * k}px sans-serif`;
    ctx.font = face;
    canvas.width = Math.ceil(ctx.measureText(text).width) + k * 2;
    canvas.height = Math.ceil(size * k * 1.6);
    ctx = canvas.getContext("2d")!;
    ctx.font = face;
    ctx.fillStyle = `rgb(${[color.red, color.green, color.blue].map((v) => Math.round(v * 255)).join(",")})`;
    ctx.fillText(text, 0, size * k * 1.15);
    const image = await this.doc.embedPng(canvas.toDataURL("image/png"));
    this.page.drawImage(image, { x, y: y - size * 0.45, width: canvas.width / k, height: canvas.height / k });
  }

  private width(text: string, size: number, bold?: boolean) {
    const font = bold ? this.bold : this.font;
    if (this.encodable(text, font)) return font.widthOfTextAtSize(text, size);
    const ctx = document.createElement("canvas").getContext("2d")!;
    ctx.font = `${bold ? "700 " : ""}${size}px sans-serif`;
    return ctx.measureText(text).width;
  }

  wrap(text: string, max: number, size: number, bold?: boolean) {
    const out: string[] = [];
    for (const para of text.replace(/\t/g, " ").split(/\r?\n/)) {
      let line = "";
      for (const word of para.split(/(?<= )/)) {
        if (this.width(line + word.trimEnd(), size, bold) <= max) {
          line += word;
          continue;
        }
        if (line) out.push(line.trimEnd());
        line = "";
        // long words, and scripts written without spaces, break anywhere
        for (const char of word) {
          if (line && this.width(line + char, size, bold) > max) {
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

  async text(text: string, size: number, o: { bold?: boolean; color?: typeof INK; gap?: number } = {}) {
    for (const line of this.wrap(text, W - 2 * M, size, o.bold)) {
      this.room(size * 1.4);
      this.y -= size;
      await this.line(line, M, this.y, size, o);
      this.y -= size * 0.4;
    }
    this.y -= o.gap ?? 0;
  }

  async finish(label: string) {
    const pages = this.doc.getPages();
    for (const [i, page] of pages.entries()) {
      this.page = page;
      const right = `Page ${i + 1} of ${pages.length}`;
      await this.line(label, M, 24, 8, { color: SOFT });
      await this.line(right, W - M - this.width(right, 8), 24, 8, { color: SOFT });
      if (this.draft)
        page.drawText("DRAFT, NOT SEALED", {
          x: 92, y: 210, size: 50, font: this.bold, color: INK, opacity: 0.2, rotate: degrees(52),
        });
    }
  }
}

const fit = (image: PDFImage) => {
  const scale = Math.min(COL / image.width, BOX / image.height);
  return { width: image.width * scale, height: image.height * scale };
};

const twos = (photos: Photo[]) =>
  photos.flatMap((p, i): [Photo, Photo | undefined][] => (i % 2 ? [] : [[p, photos[i + 1]]]));

export const buildReport = async (home: Home, phase: Phase, draft: boolean, checkUrl: string) => {
  const doc = await PDFDocument.create();
  doc.setTitle(`${phaseName[phase]} condition report`);
  doc.setCreator(BRAND);
  const w = new Writer(doc, await doc.embedFont(StandardFonts.Helvetica), await doc.embedFont(StandardFonts.HelveticaBold), draft);

  const images = new Map<string, PDFImage>();
  const embed = async (photo: Photo) => {
    let image = images.get(photo.id);
    if (!image) images.set(photo.id, (image = await doc.embedJpg(await photo.image.arrayBuffer())));
    return image;
  };
  const rooms = home.rooms
    .map((room) => ({
      ...room,
      photos: phase === "in" ? photosFor(room, "in") : room.photos,
    }))
    .filter((r) => r.photos.length || r.notes.in.trim() || (phase === "out" && r.notes.out.trim()));
  const numbers = new Map(rooms.flatMap((r) => r.photos).map((p, i) => [p.id, i + 1]));

  w.page.drawRectangle({ x: 0, y: H - 14, width: W, height: 14, color: SHEET[phase] });
  w.y -= 14;
  await w.text(`${phaseName[phase]} condition report`, 24, { bold: true, gap: 8 });
  await w.text(home.address, 13, { gap: 4 });
  if (home.people.trim()) await w.text(home.people.trim(), 10, { color: SOFT });
  await w.text(
    `Made on ${new Date().toISOString().slice(0, 10)}. ${rooms.length} ${rooms.length === 1 ? "room" : "rooms"}, ${numbers.size} ${numbers.size === 1 ? "photo" : "photos"}.`,
    10, { color: SOFT, gap: 14 },
  );

  const cell = async (photo: Photo | undefined, x: number, top: number, empty: string) => {
    w.page.drawRectangle({ x, y: top - BOX, width: COL, height: BOX, borderColor: LINE, borderWidth: 0.7 });
    if (!photo) {
      await w.line(empty, x + 10, top - BOX / 2, 9, { color: SOFT });
      return;
    }
    const image = await embed(photo);
    const size = fit(image);
    w.page.drawImage(image, { x: x + (COL - size.width) / 2, y: top - BOX + (BOX - size.height) / 2, ...size });
    await w.line(`${numbers.get(photo.id)}. ${photoTime(photo)}`, x, top - BOX - 12, 8, { color: SOFT });
  };

  for (const room of rooms) {
    w.room(60 + (room.photos.length ? ROW : 0));
    w.page.drawLine({ start: { x: M, y: w.y }, end: { x: W - M, y: w.y }, thickness: 1.5, color: INK });
    w.y -= 8;
    await w.text(room.name || "Unnamed room", 15, { bold: true, gap: 4 });
    for (const p of phase === "in" ? (["in"] as const) : (["in", "out"] as const)) {
      const note = room.notes[p].trim();
      if (note) await w.text(phase === "in" ? note : `${phaseName[p]}: ${note}`, 10, { gap: 4 });
    }
    w.y -= 4;
    const rows = phase === "in" ? twos(room.photos) : pairs(room);
    if (phase === "out" && rows.length) {
      w.room(20 + ROW);
      for (const [i, p] of (["in", "out"] as const).entries()) {
        const x = M + i * (COL + GAP);
        w.page.drawRectangle({ x, y: w.y - 16, width: COL, height: 16, color: SHEET[p] });
        await w.line(phaseName[p], x + 6, w.y - 11.5, 9, { bold: true });
      }
      w.y -= 22;
    }
    for (const [left, right] of rows) {
      w.room(ROW);
      await cell(left, M, w.y, "No move-in photo of this");
      if (right || phase === "out") await cell(right, M + COL + GAP, w.y, "No move-out photo of this");
      w.y -= ROW;
    }
    w.y -= 8;
  }

  w.room(130);
  await w.text("Signatures", 15, { bold: true, gap: 4 });
  await w.text("Sign to say this is how the home looked on the day.", 10, { color: SOFT, gap: 44 });
  for (const [i, who] of ["Tenant, name and date", "Landlord or agent, name and date"].entries()) {
    const x = M + i * (COL + GAP);
    w.page.drawLine({ start: { x, y: w.y }, end: { x: x + COL, y: w.y }, thickness: 0.7, color: INK });
    await w.line(who, x, w.y - 12, 8, { color: SOFT });
  }
  w.y -= 40;

  w.room(110);
  await w.text(draft ? "This is a draft" : "Check this file", 15, { bold: true, gap: 4 });
  await w.text(
    draft
      ? "It has no seal, so nobody can tell whether it was changed after it was made."
      : `Open ${checkUrl} and choose this PDF. It says when the file was sealed and whether anything in it has changed since. The seal does not say who took the photos or when; the times under them come from the camera or device.`,
    10, { gap: 10 },
  );
  if (numbers.size) {
    await w.text("SHA-256 of each original photo. Keep the originals: a match shows the photo is the same file.", 9, { color: SOFT, gap: 4 });
    for (const photo of rooms.flatMap((r) => r.photos)) await w.text(`${numbers.get(photo.id)}. ${photo.hash}`, 7.5, { color: SOFT });
  }
  await w.finish(`${phaseName[phase]} condition report`);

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
