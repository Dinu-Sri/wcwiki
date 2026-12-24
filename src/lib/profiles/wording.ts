import type { FactKind } from "@prisma/client";
import type { PublishedFact, PublishedImage, PublishedProfile } from "./published";
import type { FactValue } from "./values";

const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];

const dayAndMonth = (date: string) => {
  const [, month, day] = date.split("-");
  return [day && Number(day), month && MONTHS[Number(month) - 1]].filter(Boolean).join(" ");
};

/** "1775-04-23" as "23 April 1775". */
export const formatDate = (date: string, about = false) =>
  `${about ? "about " : ""}${[dayAndMonth(date), date.slice(0, 4)].filter(Boolean).join(" ")}`;

/** Text with its source numbers apart: ["Born.", 1, " Died."] */
export const splitMarkers = (text: string): (string | number)[] =>
  text.split(/\[source:(\d+)\]/).flatMap((part, index): (string | number)[] => {
    if (index % 2) return [Number(part)];
    return part ? [part] : [];
  });

export const plainText = (text: string) => text.replace(/\[source:[^\]\s]+\]/g, "").trim();

const joined = (...parts: unknown[]) => parts.filter(Boolean).join(", ");
export const ofKind = (copy: PublishedProfile, ...kinds: FactKind[]) => copy.facts.filter((fact) => kinds.includes(fact.kind));
const first = (copy: PublishedProfile, kind: FactKind) => ofKind(copy, kind)[0]?.value;
const yearOf = (value: FactValue) => `${value.about ? "about " : ""}${String(value.date).slice(0, 4)}`;

/** "English painter" */
export function painterOf(copy: PublishedProfile): string {
  const nationality = first(copy, "NATIONALITY");
  return nationality ? `${nationality.text} painter` : "Watercolour painter";
}

/** "1775 to 1851" or "born 1960" */
export function lifeYears(copy: PublishedProfile): string {
  const born = first(copy, "BIRTH");
  const died = first(copy, "DEATH");
  return born && died ? `${yearOf(born)} to ${yearOf(died)}` : born ? `born ${yearOf(born)}` : died ? `died ${yearOf(died)}` : "";
}

/** "English painter, 1775 to 1851" */
export function lifeLine(copy: PublishedProfile): string {
  const home = first(copy, "RESIDENCE");
  const line = joined(painterOf(copy), lifeYears(copy));
  return home && copy.kind === "LIVING" ? `${line}. Lives in ${home.text}.` : line;
}

function trainingYears({ startYear, endYear }: FactValue) {
  if (startYear && endYear) return startYear === endYear ? startYear : `${startYear} to ${endYear}`;
  return startYear ? `from ${startYear}` : endYear ? `until ${endYear}` : "";
}

/** One fact in a few words, for lists. */
export function factText({ kind, value }: Pick<PublishedFact, "kind" | "value">): string {
  switch (kind) {
    case "BIRTH":
    case "DEATH": return joined(formatDate(String(value.date), value.about === true), value.place);
    case "TRAINING": return joined(value.institution, value.place, trainingYears(value));
    case "MEMBERSHIP": return joined(value.organisation, value.role, value.year);
    case "COLLECTION": return joined(value.institution, value.place);
    case "AWARD": return joined(value.title, value.organisation, value.year);
    case "LINK": return new URL(String(value.url)).hostname.replace(/^www\./, "");
    default: return String(value.text ?? value.title);
  }
}

export type KeyFact = { label: string; items: { text: string; href?: string; fact: PublishedFact }[] };

const KEY_FACTS: [string, FactKind][] = [
  ["Full name", "NAME"], ["Born", "BIRTH"], ["Died", "DEATH"], ["Nationality", "NATIONALITY"], ["Based in", "RESIDENCE"],
  ["Trained", "TRAINING"], ["Memberships", "MEMBERSHIP"], ["Technique", "TECHNIQUE"], ["See the work", "COLLECTION"],
];
const RECORD_NAMES: Record<string, string> = { ulan: "Getty ULAN", wikidata: "Wikidata" };

/** Links to the artist's own places online. Catalogue records are listed with the key facts. */
export const artistLinks = (copy: PublishedProfile) => ofKind(copy, "LINK").filter(({ value }) => !RECORD_NAMES[String(value.platform)]);

export function keyFacts(copy: PublishedProfile): KeyFact[] {
  const rows: KeyFact[] = KEY_FACTS.map(([label, kind]) => ({
    label,
    items: ofKind(copy, kind).filter(({ value }) => kind !== "NAME" || value.text !== copy.name).map((fact) => ({ text: factText(fact), fact })),
  }));
  const links = ofKind(copy, "LINK").map((fact) => ({ platform: String(fact.value.platform), href: String(fact.value.url), fact }));
  rows.push(
    { label: "Website", items: links.filter((link) => link.platform === "website").map(({ href, fact }) => ({ text: factText(fact), href, fact })) },
    {
      label: "Catalogue records",
      items: links.filter((link) => RECORD_NAMES[link.platform]).map(({ platform, href, fact }) => ({ text: RECORD_NAMES[platform], href, fact })),
    },
  );
  return rows.filter((row) => row.items.length);
}

export type TimelineEntry = { year: number; text: string; fact: PublishedFact };

function lifeEvent(word: string, value: FactValue) {
  const place = value.place ? ` in ${value.place}` : "";
  const day = dayAndMonth(String(value.date));
  return value.about ? `${word}${place} about this year.` : `${joined(`${word}${place}`, day)}.`;
}

/** Dated facts in order. A living artist's awards have their own section, so only events are listed. */
export function timeline(copy: PublishedProfile): TimelineEntry[] {
  const entries = copy.facts.flatMap((fact): TimelineEntry[] => {
    const { kind, value } = fact;
    const entry = (year: unknown, text: string) => (year ? [{ year: Number(year), text, fact }] : []);
    if (kind === "EVENT") return entry(value.year, String(value.text).trim().replace(/([^.!?])$/, "$1."));
    if (copy.kind === "LIVING") return [];
    switch (kind) {
      case "BIRTH": return entry(String(value.date).slice(0, 4), lifeEvent("Born", value));
      case "DEATH": return entry(String(value.date).slice(0, 4), lifeEvent("Dies", value));
      case "TRAINING": return entry(value.startYear, `Starts training: ${joined(value.institution, value.place)}.`);
      case "MEMBERSHIP": return entry(value.year, `${joined(value.role ?? "Member", value.organisation)}.`);
      case "AWARD": return entry(value.year, `${joined(value.title, value.organisation)}.`);
      default: return [];
    }
  });
  const rank = ({ fact }: TimelineEntry) => (fact.kind === "BIRTH" ? 0 : fact.kind === "DEATH" ? 2 : 1);
  return entries.sort((a, b) => a.year - b.year || rank(a) - rank(b));
}

/** The later of the last review by staff and the last change by the artist. */
export const lastChange = (publishedAt: Date, artistPartAt: Date | null) => (artistPartAt && artistPartAt > publishedAt ? artistPartAt : publishedAt);

/** "1 to 3 May 2026", or one date when it is one day. */
export function formatDays(starts: string, ends: string | null): string {
  if (!ends || ends === starts) return formatDate(starts);
  if (starts.slice(0, 7) === ends.slice(0, 7)) return `${Number(starts.slice(8))} to ${formatDate(ends)}`;
  return `${starts.slice(0, 4) === ends.slice(0, 4) ? dayAndMonth(starts) : formatDate(starts)} to ${formatDate(ends)}`;
}

/** Who keeps a verified page. A representative is never called the artist. */
export const keeperName = (owner: "artist" | "representative" | null) => (owner === "representative" ? "the artist's representative" : "the artist");

/** Dates from sources that disagree are typed as "1776" or "1776-05-02". */
export const otherText = (value: string) => (/^\d{4}(-\d{2}){0,2}$/.test(value) ? formatDate(value) : value);

export const captionOf = ({ title, year }: PublishedImage) => (year ? `${title}, ${year}` : title);
export const licenceLine = (image: PublishedImage) =>
  image.right === "PUBLIC_DOMAIN" ? "Public domain" : image.right === "OPEN_LICENCE" ? image.licence : null;
/** Credit and licence, each ending in one full stop. */
export const creditOf = (image: PublishedImage) =>
  [image.credit, licenceLine(image)].filter(Boolean).map((text) => `${String(text).replace(/\.$/, "")}.`).join(" ");

export const FACT_NAMES: Record<FactKind, string> = {
  NAME: "Full name", BIRTH: "Born", DEATH: "Died", NATIONALITY: "Nationality", RESIDENCE: "Based in", TRAINING: "Training",
  MEMBERSHIP: "Membership", AWARD: "Award", EXHIBITION: "Exhibition", COLLECTION: "Collection", BOOK: "Book", PRESS: "Press",
  TEACHING: "Teaching", TECHNIQUE: "Technique", EVENT: "Event", LINK: "Link",
};
