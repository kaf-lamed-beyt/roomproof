import exifr from "exifr";
import type { Phase, Photo } from "./types";

const MAX_SIDE = 1600;

export const sha256 = async (bytes: BufferSource) =>
  Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256", bytes)), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");

// "2026:12:27 14:03:22" as written by the camera, kept as text so no time zone is guessed
const cameraTime = async (bytes: ArrayBuffer) => {
  try {
    const tags = await exifr.parse(bytes, { pick: ["DateTimeOriginal"], reviveValues: false });
    const m = /^(\d{4}):(\d\d):(\d\d) (\d\d:\d\d)/.exec(String(tags?.DateTimeOriginal ?? ""));
    return m && m[1] !== "0000" ? `${m[1]}-${m[2]}-${m[3]} ${m[4]}` : null;
  } catch {
    return null;
  }
};

export const readPhoto = async (file: File, phase: Phase, pairOf?: string): Promise<Photo> => {
  const bytes = await file.arrayBuffer();
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" }).catch(() => {
    throw new Error(`${file.name} isn't a photo this browser can open. Try a JPEG or PNG.`);
  });
  const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d")!.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const image = await new Promise<Blob>((ok, no) =>
    canvas.toBlob((b) => (b ? ok(b) : no(new Error(`Couldn't read ${file.name}.`))), "image/jpeg", 0.82),
  );
  return {
    id: crypto.randomUUID(),
    phase,
    image,
    hash: await sha256(bytes),
    takenAt: await cameraTime(bytes),
    addedAt: new Date().toISOString(),
    ...(pairOf ? { pairOf } : {}),
  };
};

export const photoTime = (photo: Photo) =>
  photo.takenAt ? `Taken ${photo.takenAt}` : `Added ${photo.addedAt.slice(0, 10)}, no camera time`;
