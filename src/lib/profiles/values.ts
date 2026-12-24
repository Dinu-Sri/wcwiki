import type { FactKind } from "@prisma/client";
import { isHttpUrl } from "@/lib/editable-fields";

export type FactValue = Record<string, string | number | boolean>;
export type ParsedValue = { ok: true; value: FactValue } | { ok: false; error: string };

export type FieldType = "text" | "longText" | "date" | "year" | "url" | "flag" | "platform";
export type FactField = { name: string; label: string; type: FieldType; required?: boolean };

/** The sites each platform lives on. A website can be anywhere. */
const PLATFORM_HOSTS: Record<string, string[] | null> = {
  website: null,
  instagram: ["instagram.com"],
  facebook: ["facebook.com"],
  youtube: ["youtube.com"],
  x: ["x.com", "twitter.com"],
  pinterest: ["pinterest.com"],
  behance: ["behance.net"],
  ulan: ["vocab.getty.edu", "getty.edu"],
  wikidata: ["wikidata.org"],
};
export const PLATFORMS = Object.keys(PLATFORM_HOSTS);

function isOnPlatform(platform: string, address: string) {
  const hosts = PLATFORM_HOSTS[platform];
  const host = new URL(address).hostname;
  return !hosts || hosts.some((name) => host === name || host.endsWith(`.${name}`));
}

const need = (name: string, label: string, type: FieldType = "text"): FactField => ({ name, label, type, required: true });
const may = (name: string, label: string, type: FieldType = "text"): FactField => ({ name, label, type });

const place = may("place", "Place");
const year = may("year", "Year", "year");
const url = may("url", "Web address", "url");
const date = [need("date", "Date (YYYY, YYYY-MM or YYYY-MM-DD)", "date"), may("about", "Approximate", "flag"), place];

/** The fields of each kind of fact. The staff forms are built from this too. */
export const FACT_FIELDS: Record<FactKind, FactField[]> = {
  NAME: [need("text", "Name")],
  NATIONALITY: [need("text", "Nationality")],
  RESIDENCE: [need("text", "Lives in")],
  TECHNIQUE: [need("text", "Technique", "longText")],
  BIRTH: date,
  DEATH: date,
  TRAINING: [
    need("institution", "School or teacher"), place,
    may("startYear", "Start year", "year"), may("endYear", "End year", "year"),
  ],
  MEMBERSHIP: [need("organisation", "Society"), may("role", "Role"), year],
  AWARD: [need("title", "Award"), need("organisation", "Awarded by"), year, place],
  EXHIBITION: [
    need("title", "Exhibition"), need("venue", "Venue"), need("year", "Year", "year"), place,
    may("solo", "Solo exhibition", "flag"),
  ],
  COLLECTION: [need("institution", "Museum or collection"), place],
  BOOK: [need("title", "Title"), may("publisher", "Publisher"), year, may("isbn", "ISBN")],
  PRESS: [need("title", "Title"), need("publication", "Publication"), year, url],
  TEACHING: [need("title", "Title"), may("organisation", "Organisation"), place, year, url],
  EVENT: [need("year", "Year", "year"), need("text", "What happened", "longText")],
  LINK: [need("platform", "Platform", "platform"), need("url", "Web address", "url")],
};

function isPastDate(value: string) {
  const match = /^(\d{4})(?:-(\d{2})(?:-(\d{2}))?)?$/.exec(value);
  if (!match || Number(match[1]) < 1000) return false;
  const full = `${match[1]}-${match[2] ?? "01"}-${match[3] ?? "01"}`;
  const parsed = new Date(`${full}T00:00:00Z`);
  // JavaScript turns 30 February into 1 March, so compare what came back.
  return !Number.isNaN(parsed.getTime()) && parsed.toISOString().startsWith(full) && parsed.getTime() <= Date.now();
}

function isValid(type: FieldType, value: string | number | boolean) {
  switch (type) {
    case "text": return typeof value === "string" && value.length <= 300;
    case "longText": return typeof value === "string" && value.length <= 1000;
    case "date": return typeof value === "string" && isPastDate(value);
    case "url": return isHttpUrl(value) && value.length <= 1000;
    case "platform": return typeof value === "string" && PLATFORMS.includes(value);
    case "flag": return typeof value === "boolean";
    case "year":
      return typeof value === "number" && Number.isInteger(value) && value >= 1000 && value <= new Date().getUTCFullYear() + 1;
  }
}

export function parseFactValue(kind: FactKind, input: unknown): ParsedValue {
  const fields = Object.hasOwn(FACT_FIELDS, kind) ? FACT_FIELDS[kind] : null;
  if (!fields) return { ok: false, error: "Unknown kind of fact" };
  if (typeof input !== "object" || input === null || Array.isArray(input)) {
    return { ok: false, error: "Fill in the fact" };
  }

  const given = input as Record<string, unknown>;
  const unknown = Object.keys(given).find((name) => !fields.some((field) => field.name === name));
  if (unknown) return { ok: false, error: `Unknown field: ${unknown}` };

  const value: FactValue = {};
  for (const field of fields) {
    const raw = given[field.name];
    const item = typeof raw === "string" ? raw.trim() : raw;
    if (item === undefined || item === null || item === "") {
      if (field.required) return { ok: false, error: `${field.label} is required` };
      continue;
    }
    if (typeof item === "object" || !isValid(field.type, item as string | number | boolean)) {
      return { ok: false, error: `${field.label} is not valid` };
    }
    value[field.name] = item as string | number | boolean;
  }
  if (kind === "LINK" && !isOnPlatform(String(value.platform), String(value.url))) {
    return { ok: false, error: "The web address does not belong to this platform" };
  }
  return { ok: true, value };
}

/** An artist can ask for these. Names and dates are disputes about a fact on the page, and links are their own to change. */
export const NEW_FACT_KINDS = (Object.keys(FACT_FIELDS) as FactKind[]).filter((kind) => !["NAME", "BIRTH", "DEATH", "LINK"].includes(kind));
