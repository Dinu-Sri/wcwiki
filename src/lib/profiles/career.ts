import type { PublishedFact, PublishedProfile } from "./published";
import { ofKind } from "./wording";

export const newestFirst = (facts: PublishedFact[]) => [...facts].sort((a, b) => Number(b.value.year ?? 0) - Number(a.value.year ?? 0));

const NAMES = { AWARD: "title", EXHIBITION: "title", BOOK: "title", PRESS: "title", TEACHING: "title", MEMBERSHIP: "organisation" } as const;

function detailOf({ kind, value }: PublishedFact) {
  const parts = {
    AWARD: [value.organisation, value.place],
    MEMBERSHIP: [value.role],
    EXHIBITION: [value.venue, value.place, value.solo && "solo exhibition"],
    BOOK: [value.publisher, value.isbn && `ISBN ${value.isbn}`],
    PRESS: [value.publication],
    TEACHING: [value.organisation, value.place],
  }[kind as keyof typeof NAMES];
  return parts.filter(Boolean).join(", ");
}

/** One line of a career record: its name, and the rest in words. */
export const recordOf = (fact: PublishedFact) => ({ name: String(fact.value[NAMES[fact.kind as keyof typeof NAMES]]), detail: detailOf(fact) });

export function careerParts(copy: PublishedProfile) {
  // A historical timeline already lists dated awards, and key facts list memberships.
  const awards = copy.kind === "HISTORICAL" ? ofKind(copy, "AWARD").filter((fact) => !fact.value.year) : ofKind(copy, "AWARD", "MEMBERSHIP");
  return { awards, exhibitions: ofKind(copy, "EXHIBITION"), teaching: ofKind(copy, "TEACHING"), books: ofKind(copy, "BOOK"), press: ofKind(copy, "PRESS") };
}

export function careerTitle({ awards, exhibitions }: ReturnType<typeof careerParts>) {
  return awards.length && exhibitions.length ? "Awards and exhibitions" : awards.length ? "Awards and honours" : exhibitions.length ? "Exhibitions" : null;
}
export function pressTitle({ books, press }: ReturnType<typeof careerParts>) {
  return books.length && press.length ? "Press and books" : books.length ? "Books" : press.length ? "Press" : null;
}
