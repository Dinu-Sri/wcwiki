import type { ImageRight, ProfileImageRole } from "@prisma/client";
import { isHttpUrl } from "@/lib/editable-fields";

export const MAX_COMMENTARY_IMAGES = 8;
export const COMMENTARY_MAX_SIDE = 600;
export const MIN_COMMENTARY_NOTE = 80;
export const SMALL_WIDTH = 960;
export const COVER_MIN_WIDTH = 1200;

export const IMAGE_RIGHTS: ImageRight[] = ["PUBLIC_DOMAIN", "OPEN_LICENCE", "ARTIST_PROVIDED", "PERMITTED", "COMMENTARY"];
/** Rights that rest on what an artist told a person, so a key cannot record or change them. */
export const isFromArtist = (right: ImageRight) => right === "ARTIST_PROVIDED" || right === "PERMITTED";
export const IMAGE_ROLES: ProfileImageRole[] = ["PAINTING", "PORTRAIT"];

type Shown = { url: string; width: number; right: ImageRight };

/** The copy for phones. Commentary images are already small and have none. */
export const smallImageUrl = (image: Shown) =>
  image.width > SMALL_WIDTH && image.right !== "COMMENTARY" ? image.url.replace(/\.webp$/, `-${SMALL_WIDTH}.webp`) : null;

/** A permission may cover less than the page header, so only freely usable paintings qualify. */
export const canBeCover = (image: Shown & { role: ProfileImageRole }) =>
  image.role === "PAINTING" && image.width >= COVER_MIN_WIDTH &&
  ["PUBLIC_DOMAIN", "OPEN_LICENCE", "ARTIST_PROVIDED"].includes(image.right);

export type ImageDetails = {
  role: ProfileImageRole;
  right: ImageRight;
  title: string;
  year: number | null;
  credit: string;
  sourceUrl: string | null;
  rightNote: string | null;
  note: string | null;
};

export const IMAGE_FIELDS = ["role", "right", "title", "year", "credit", "sourceUrl", "rightNote", "note"] as const;

/** Length of a note without padding, so spaces cannot fill the minimum. */
export const noteLength = (note: string) => note.replace(/\s+/g, " ").trim().length;

export function parseImageDetails(
  input: Record<string, unknown>
): { ok: true; value: ImageDetails } | { ok: false; error: string } {
  const no = (error: string) => ({ ok: false as const, error });
  const unknown = Object.keys(input).find((name) => !(IMAGE_FIELDS as readonly string[]).includes(name));
  if (unknown) return no(`Unknown field: ${unknown}`);

  const role = IMAGE_ROLES.find((item) => item === input.role);
  const right = IMAGE_RIGHTS.find((item) => item === input.right);
  if (!role) return no("Say if this is a painting or a portrait");
  if (!right) return no("Choose why we may show this image");

  const texts: Record<string, string | null> = {};
  for (const name of ["title", "credit", "sourceUrl", "rightNote", "note"]) {
    const value = input[name] ?? null;
    if (value !== null && (typeof value !== "string" || value.length > (name === "note" ? 2000 : 1000))) {
      return no(`The ${name} is not valid`);
    }
    texts[name] = value?.trim() || null;
  }
  const { title, credit, sourceUrl, rightNote, note } = texts;
  if (!title) return no("Title is required");
  if (!credit) return no("Credit is required");
  if (sourceUrl && !isHttpUrl(sourceUrl)) return no("The source must start with http:// or https://");

  const year = input.year ?? null;
  if (year !== null && (typeof year !== "number" || !Number.isInteger(year) || year < 1000 || year > new Date().getUTCFullYear() + 1)) {
    return no("The year is not valid");
  }

  if (right === "COMMENTARY") {
    if (role === "PORTRAIT") return no("A portrait needs permission or an open licence");
    if (!sourceUrl) return no("Say where the image comes from");
    if (noteLength(note ?? "") < MIN_COMMENTARY_NOTE) {
      return no(`Write at least ${MIN_COMMENTARY_NOTE} characters about this painting`);
    }
  } else if (right !== "PUBLIC_DOMAIN" && !rightNote) {
    return no("Write who agreed and when, or the name of the licence");
  }
  return { ok: true, value: { role, right, title, year, credit, sourceUrl, rightNote, note } };
}
