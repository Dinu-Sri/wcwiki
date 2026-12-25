import { isHttpUrl } from "@/lib/editable-fields";
import type { PublishedFact, PublishedImage, PublishedProfile } from "./published";
import { parseFactValue } from "./values";

export type Workshop = { title: string; starts: string; ends: string | null; place: string; url: string | null };
export type ArtistPart = {
  statement: string;
  links: { platform: string; url: string }[];
  workshops: Workshop[];
  contact: { kind: "page" | "email"; value: string } | null;
};

export const EMPTY_PART: ArtistPart = { statement: "", links: [], workshops: [], contact: null };
export const MAX_STATEMENT = 1200;
export const MAX_WORKSHOPS = 20;
export const MAX_ARTIST_PAINTINGS = 24;
/** Catalogue records are facts that staff check. */
export const ARTIST_PLATFORMS = ["website", "instagram", "facebook", "youtube", "x", "pinterest", "behance"];
export const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

class Problem extends Error {}
const no = (message: string): never => { throw new Problem(message); };

/** Source numbers belong to text that staff checked. */
const withoutMarkers = (text: string) => text.replace(/\[source:[^\]]*\]/g, "").trim();

function record(value: unknown, names: string[]): Record<string, unknown> {
  if (typeof value !== "object" || value === null || Array.isArray(value)) return no("Invalid request");
  const unknown = Object.keys(value).find((name) => !names.includes(name));
  return unknown ? no(`Unknown field: ${unknown}`) : (value as Record<string, unknown>);
}
function words(value: unknown, label: string, limit: number, required = true) {
  if (typeof value !== "string" || value.length > limit) return no(`${label} is not valid`);
  const text = withoutMarkers(value);
  return text || !required ? text : no(`${label} is required`);
}
const list = (value: unknown, label: string, limit: number) =>
  Array.isArray(value) && value.length <= limit ? (value as unknown[]) : no(`Use at most ${limit} ${label}`);
const address = (value: unknown, label: string) =>
  isHttpUrl(value) && value.length <= 1000 ? value : no(`${label} must start with http:// or https://`);

function day(value: unknown, label: string) {
  const text = typeof value === "string" && /^20\d{2}-\d{2}-\d{2}$/.test(value) ? value : no(`${label} is not a valid date`);
  const parsed = new Date(`${text}T00:00:00Z`);
  // JavaScript turns 30 February into 2 March, so compare what came back.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(text) ? text : no(`${label} is not a valid date`);
}

function parseLink(input: unknown) {
  const { platform, url } = record(input, ["platform", "url"]);
  if (!ARTIST_PLATFORMS.includes(String(platform))) return no("Choose a site from the list");
  const parsed = parseFactValue("LINK", { platform, url });
  return parsed.ok ? { platform: String(platform), url: String(parsed.value.url) } : no(parsed.error);
}

function parseWorkshop(input: unknown): Workshop {
  const item = record(input, ["title", "starts", "ends", "place", "url"]);
  const starts = day(item.starts, "The first day");
  const ends = item.ends ? day(item.ends, "The last day") : null;
  if (ends && ends < starts) no("The last day is before the first day");
  return {
    title: words(item.title, "The workshop title", 200), starts, ends, place: words(item.place, "The place", 200),
    url: item.url ? address(item.url, "The workshop address") : null,
  };
}

function parseContact(input: unknown): ArtistPart["contact"] {
  if (input === null || input === undefined) return null;
  const { kind, value } = record(input, ["kind", "value"]);
  if (kind === "page") return { kind, value: address(value, "The contact page") };
  if (kind !== "email") return no("Choose a page or an email address");
  return typeof value === "string" && value.length <= 200 && EMAIL.test(value.trim()) ? { kind, value: value.trim() } : no("The email address is not valid");
}

export function parseArtistPart(input: unknown): { ok: true; value: ArtistPart } | { ok: false; error: string } {
  try {
    const part = record(input, ["statement", "links", "workshops", "contact"]);
    const links = list(part.links, "links", ARTIST_PLATFORMS.length).map(parseLink);
    if (new Set(links.map((link) => link.platform)).size !== links.length) no("Add each site once");
    return {
      ok: true,
      value: {
        statement: words(part.statement, "The statement", MAX_STATEMENT, false), links,
        workshops: list(part.workshops, "workshops", MAX_WORKSHOPS).map(parseWorkshop), contact: parseContact(part.contact),
      },
    };
  } catch (error) {
    if (error instanceof Problem) return { ok: false, error: error.message };
    throw error;
  }
}

/** What this account wrote. Text from an earlier owner of the page is not theirs. */
export function partOf(profile: { artistPart: unknown; artistPartBy: string | null }, ownerId: string | null): ArtistPart {
  if (!ownerId || profile.artistPartBy !== ownerId) return EMPTY_PART;
  const parsed = parseArtistPart(profile.artistPart);
  return parsed.ok ? parsed.value : EMPTY_PART;
}

/** The artist decides which address is theirs, so their link replaces the one staff found. */
export function withArtistLinks(copy: PublishedProfile, { links }: ArtistPart): PublishedProfile {
  const own = links.map(({ platform, url }): PublishedFact => ({
    id: `artist-${platform}`, kind: "LINK", value: { platform, url }, result: "CONFIRMED", sources: [], others: [], byArtist: true,
  }));
  const replaced = (fact: PublishedFact) => fact.kind === "LINK" && links.some((link) => link.platform === fact.value.platform);
  return { ...copy, facts: [...copy.facts.filter((fact) => !replaced(fact)), ...own] };
}

/** The page visitors see: the reviewed copy with the artist's own part. "images" are the artist's paintings. */
export function joinArtist(copy: PublishedProfile, part: ArtistPart, images: PublishedImage[], now = new Date()) {
  const ownCover = images.some((image) => image.cover);
  const staffImages = copy.images
    .filter((image) => !images.length || image.right !== "COMMENTARY" || image.role === "PORTRAIT")
    .map((image) => (ownCover ? { ...image, cover: false } : image));
  // It is still the last day somewhere on earth for 12 hours after midnight UTC.
  const today = new Date(now.getTime() - 12 * 60 * 60 * 1000).toISOString().slice(0, 10);
  const workshops = part.workshops
    .filter(({ starts, ends }) => (ends ?? starts) >= today)
    .sort((a, b) => a.starts.localeCompare(b.starts));
  return { profile: { ...withArtistLinks(copy, part), images: [...images, ...staffImages] }, statement: part.statement, workshops, contact: part.contact };
}
