import type { EvidenceStance, FactKind, ProfileKind, SourceLevel } from "@prisma/client";
import { groupSources, type SourceIdentity } from "./same-source";
import type { FactValue } from "./values";

export type EvidenceInput = {
  stance: EvidenceStance;
  originalRecord: boolean;
  locator: string | null;
  otherValue: string | null;
  source: SourceIdentity & { level: SourceLevel };
};

export type Verdict = {
  result: "CONFIRMED" | "ACCORDING_TO_ARTIST" | "DISPUTED" | "BLOCKED";
  /** Shown to staff. Empty unless the fact is blocked. */
  reasons: string[];
};

/** These need the original record or two independent sources. */
const STRICT: FactKind[] = ["BIRTH", "DEATH", "AWARD", "MEMBERSHIP", "COLLECTION"];
/** The artist's word is never enough for these. */
const NOT_FROM_ARTIST: FactKind[] = ["AWARD", "MEMBERSHIP", "COLLECTION"];
/** The artist is the authority on these. */
const ARTIST_KNOWS: FactKind[] = ["LINK", "TEACHING"];

const lacksPage = (item: EvidenceInput) => item.source.level === "BOOK" && !item.locator?.trim();
const counts = (item: EvidenceInput) => item.source.level !== "LEAD" && !lacksPage(item);
const isYear = (text: string) => /^\d{4}$/.test(text.trim());

export function assessFact(
  fact: { kind: FactKind; value: FactValue },
  profileKind: ProfileKind,
  evidence: EvidenceInput[]
): Verdict {
  const blocked = (...reasons: string[]): Verdict => ({ result: "BLOCKED", reasons });
  const usable = evidence.filter(counts);
  const support = usable.filter((item) => item.stance === "SUPPORTS");
  const against = usable.filter((item) => item.stance === "CONTRADICTS");

  if (profileKind === "LIVING" && fact.kind === "DEATH") {
    return blocked("This profile is for a living artist. Change the type to historical first.");
  }
  if (profileKind === "LIVING" && fact.kind === "BIRTH") {
    const fullDate = !isYear(String(fact.value.date));
    if (fullDate && !support.some((item) => item.source.level === "ARTIST")) {
      return blocked("Use the birth year only. The artist has not published the full date.");
    }
    // The other version is published too, so it must not reveal the date either.
    const reveals = (item: EvidenceInput) => item.source.level !== "ARTIST" && !!item.otherValue?.trim() && !isYear(item.otherValue);
    if (!fullDate && against.some(reveals)) {
      return blocked("Give only the year from the source that disagrees. The artist has not published the full date.");
    }
  }
  if (evidence.some((item) => item.stance === "CONTRADICTS" && lacksPage(item))) {
    return blocked("Add the page number to the book that disagrees.");
  }
  if (against.some((item) => !item.otherValue?.trim())) {
    return blocked("Say what the source that disagrees gives instead.");
  }

  // A source that repeats the artist's own text is the artist speaking again.
  const groups = groupSources(evidence.map((item) => item.source));
  const groupOf = (item: EvidenceInput) => groups.get(item.source.id);
  const artistGroups = new Set(evidence.filter((item) => item.source.level === "ARTIST").map(groupOf));
  const others = support.filter((item) => !artistGroups.has(groupOf(item)));
  const independent = new Set(others.map(groupOf));
  const fromArtist = support.length > others.length;

  const strict = STRICT.includes(fact.kind);
  const confirmed = strict
    ? others.some((item) => item.source.level === "OFFICIAL" && item.originalRecord) ||
      (independent.size > 0 && independent.size + (fromArtist ? 1 : 0) >= 2)
    : independent.size > 0 || (fromArtist && ARTIST_KNOWS.includes(fact.kind));

  if (confirmed) return { result: against.length ? "DISPUTED" : "CONFIRMED", reasons: [] };
  if (fromArtist && independent.size === 0 && !NOT_FROM_ARTIST.includes(fact.kind)) {
    return { result: against.length ? "DISPUTED" : "ACCORDING_TO_ARTIST", reasons: [] };
  }

  const reasons = [
    strict
      ? "Needs the original record, or two sources that do not copy each other. One must not be the artist."
      : "Needs a source other than Wikipedia, blogs or sales sites.",
  ];
  if (evidence.some(lacksPage)) {
    reasons.push("Add the page number to the book source so that it counts.");
  }
  return blocked(...reasons);
}
