import { type Artist, type FactKind, SourceLevel } from "@prisma/client";
import { isHttpUrl } from "@/lib/editable-fields";
import { parseFactValue } from "./values";

const listOf = (value: unknown): Record<string, unknown>[] =>
  Array.isArray(value) ? value.filter((item) => typeof item === "object" && item !== null) : [];
const short = (value: unknown, limit = 300) => (typeof value === "string" && value.trim() ? value.trim().slice(0, limit) : null);

/** What today's page says, as claims that still need sources, and its references as leads. */
export function draftFrom(artist: Artist) {
  const links = { website: artist.website, ...(artist.socialLinks as Record<string, unknown> | null) };
  const claims: [FactKind, unknown][] = [
    ["NAME", { text: artist.name }],
    ["NATIONALITY", { text: artist.nationality }],
    ["BIRTH", { date: artist.birthYear && String(artist.birthYear) }],
    ["DEATH", { date: artist.deathYear && String(artist.deathYear) }],
    ...Object.entries(links).map(([platform, url]): [FactKind, unknown] => ["LINK", { platform, url }]),
  ];
  const facts = claims.flatMap(([kind, claim]) => {
    const parsed = parseFactValue(kind, claim);
    return parsed.ok ? [{ kind, value: parsed.value }] : [];
  });

  const sources = listOf(artist.references).flatMap((reference) => {
    const title = short(reference.title);
    if (!title || !isHttpUrl(reference.url) || reference.url.length > 1000) return [];
    return [{
      level: SourceLevel.LEAD, title, url: reference.url,
      author: short(reference.author), publishedOn: short(reference.publishedDate, 100), readAt: artist.updatedAt,
    }];
  });
  return { facts, sources };
}
