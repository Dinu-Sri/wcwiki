import type { EvidenceStance, FactKind, ProfileKind, SourceLevel } from "@prisma/client";
import type { FactValue } from "./values";

export type EvidenceInput = {
  stance: EvidenceStance;
  originalRecord: boolean;
  locator: string | null;
  otherValue: string | null;
  source: { id: string; level: SourceLevel; originGroup: string | null };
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

const counts = (item: EvidenceInput) =>
  item.source.level !== "LEAD" && (item.source.level !== "BOOK" || !!item.locator?.trim());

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
  if (
    profileKind === "LIVING" && fact.kind === "BIRTH" && String(fact.value.date).length > 4 &&
    !support.some((item) => item.source.level === "ARTIST")
  ) {
    return blocked("Use the birth year only. The artist has not published the full date.");
  }
  if (against.some((item) => !item.otherValue?.trim())) {
    return blocked("Say what the source that disagrees gives instead.");
  }

  // A source that repeats the artist's own text is the artist speaking again.
  const artistGroups = new Set(
    evidence.filter((item) => item.source.level === "ARTIST").map((item) => item.source.originGroup).filter(Boolean)
  );
  const isArtist = (item: EvidenceInput) =>
    item.source.level === "ARTIST" || (item.source.originGroup !== null && artistGroups.has(item.source.originGroup));
  const others = support.filter((item) => !isArtist(item));
  const independent = new Set(others.map((item) => item.source.originGroup ?? `source:${item.source.id}`));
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
  if (evidence.some((item) => item.source.level === "BOOK" && !item.locator?.trim())) {
    reasons.push("Add the page number to the book source so that it counts.");
  }
  return blocked(...reasons);
}
