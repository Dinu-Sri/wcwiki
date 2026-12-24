import type { FactEvidence, FactKind, ImageRight, Prisma, ProfileImage, ProfileImageRole, ProfileKind, ProfileSource } from "@prisma/client";
import { smallImageUrl } from "./image-rules";
import { assessFact } from "./rules";
import { type BiographySection, parseBiography, parseQuestions, type ProfileQuestion, sourceIdsIn } from "./text";
import type { FactValue } from "./values";

/** Everything needed to build the public copy, in the order it is shown. */
export const fullProfile = {
  sources: { orderBy: { createdAt: "asc" } },
  // The artist's own paintings go live without staff, so they are never part of the reviewed copy.
  images: { where: { artistUserId: null }, orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
  facts: {
    orderBy: [{ kind: "asc" }, { position: "asc" }, { createdAt: "asc" }],
    include: { evidence: { include: { source: true }, orderBy: { id: "asc" } } },
  },
} satisfies Prisma.ArtistProfileInclude;

export type FullProfile = Prisma.ArtistProfileGetPayload<{ include: typeof fullProfile }> & { openRemovals: number };

export type PublishedFact = {
  id: string;
  kind: FactKind;
  value: FactValue;
  result: "CONFIRMED" | "ACCORDING_TO_ARTIST" | "DISPUTED";
  /** Numbers of the sources, counted from 1. */
  sources: number[];
  others: { value: string; sources: number[] }[];
  /** Added by the verified artist, not by staff. */
  byArtist?: true;
};
export type PublishedSource = Pick<ProfileSource, "title" | "publisher" | "author" | "url" | "isbn" | "archivedUrl" | "publishedOn"> & {
  readAt: string;
};
export type PublishedImage = {
  id: string;
  role: ProfileImageRole;
  right: ImageRight;
  url: string;
  smallUrl: string | null;
  width: number;
  height: number;
  title: string;
  year: number | null;
  credit: string;
  sourceUrl: string | null;
  licence: string | null;
  note: string | null;
  cover: boolean;
  byArtist?: true;
};
export type PublishedProfile = {
  version: 1;
  name: string;
  kind: ProfileKind;
  summary: string;
  biography: BiographySection[];
  questions: ProfileQuestion[];
  facts: PublishedFact[];
  sources: PublishedSource[];
  images: PublishedImage[];
};

const verdictOf = (fact: FullProfile["facts"][number], kind: ProfileKind) =>
  assessFact({ kind: fact.kind, value: fact.value as FactValue }, kind, fact.evidence);

export const publicImage = (image: ProfileImage): PublishedImage => ({
  id: image.id, role: image.role, right: image.right, url: image.url, smallUrl: smallImageUrl(image),
  width: image.width, height: image.height, title: image.title, year: image.year, credit: image.credit,
  sourceUrl: image.sourceUrl, licence: image.right === "OPEN_LICENCE" ? image.rightNote : null, note: image.note, cover: image.cover,
  ...(image.artistUserId && { byArtist: true as const }),
});

/**
 * The copy visitors see. Every field is named here on purpose: quotes, permission
 * notes, source levels and staff accounts stay private.
 */
export function buildPublished(profile: FullProfile): PublishedProfile {
  const byId = new Map(profile.sources.map((source) => [source.id, source]));
  const numbers = new Map<string, number>();
  const numberOf = (id: string) => {
    if (!numbers.has(id)) numbers.set(id, numbers.size + 1);
    return numbers.get(id)!;
  };
  const numbered = (text: string) =>
    text.replace(/\[source:([^\]\s]+)\]/g, (_marker, id: string) => (byId.has(id) ? `[source:${numberOf(id)}]` : ""));
  const cite = (evidence: FactEvidence[]) => [...new Set(evidence.map((item) => numberOf(item.sourceId)))].sort((a, b) => a - b);

  const summary = numbered(profile.summary ?? "");
  const biography = (parseBiography(profile.biography) ?? []).map(({ heading, text }) => ({ heading, text: numbered(text) }));

  const facts = profile.facts.flatMap((fact): PublishedFact[] => {
    const { result } = verdictOf(fact, profile.kind);
    if (fact.status !== "APPROVED" || result === "BLOCKED") return [];
    const usable = fact.evidence.filter((item) => item.source.level !== "LEAD");
    const against = usable.filter((item) => item.stance === "CONTRADICTS");
    const sources = cite(usable.filter((item) => item.stance === "SUPPORTS"));
    const others = [...new Set(against.map((item) => item.otherValue?.trim() ?? ""))].map((value) => ({
      value, sources: cite(against.filter((item) => item.otherValue?.trim() === value)),
    }));
    return [{ id: fact.id, kind: fact.kind, value: fact.value as FactValue, result, sources, others }];
  });

  const questions = (parseQuestions(profile.questions) ?? []).map(({ question, answer }) => ({ question, answer: numbered(answer) }));
  const images = profile.images.filter((image) => !image.hiddenAt).map((image) => ({ ...publicImage(image), note: image.note && numbered(image.note) }));

  const sources = [...numbers.keys()].map((id): PublishedSource => {
    const { title, publisher, author, url, isbn, archivedUrl, publishedOn, readAt } = byId.get(id)!;
    return { title, publisher, author, url, isbn, archivedUrl, publishedOn, readAt: readAt.toISOString() };
  });
  return { version: 1, name: profile.name, kind: profile.kind, summary, biography, questions, facts, sources, images };
}

/** What a person would call this fact. */
const factName = (value: FactValue) => String(Object.values(value).find((item) => typeof item === "string") ?? "");

/** What still stops this profile from being published, one plain sentence each. */
export function publishProblems(profile: FullProfile): string[] {
  const problems: string[] = [];
  const byId = new Map(profile.sources.map((source) => [source.id, source]));
  const biography = parseBiography(profile.biography) ?? [];
  const questions = parseQuestions(profile.questions) ?? [];
  const cited = (text: string) => sourceIdsIn(text).flatMap((id) => byId.get(id) ?? []);

  if (!profile.summary?.trim()) problems.push("Write a summary.");
  if (!biography.length) problems.push("Write at least one biography section.");
  for (const { heading, text } of biography) {
    if (!cited(text).length) problems.push(`Add a source to the section "${heading}".`);
  }
  for (const { question, answer } of questions) {
    if (!cited(answer).length) problems.push(`Add a source to the answer to "${question}".`);
  }

  const notes = profile.images.flatMap((image) => image.note ?? []);
  const text = [profile.summary ?? "", ...biography.map((item) => item.text), ...questions.map((item) => item.answer), ...notes].join("\n");
  for (const source of cited(text)) {
    if (source.level === "LEAD") problems.push(`The text cites "${source.title}", which is only a lead. Cite a better source.`);
  }
  for (const fact of profile.facts) {
    if (fact.status !== "APPROVED") continue;
    const verdict = verdictOf(fact, profile.kind);
    if (verdict.result === "BLOCKED") problems.push(`The approved fact "${factName(fact.value as FactValue)}" no longer meets the rules. ${verdict.reasons.join(" ")}`);
  }
  if (profile.openRemovals) problems.push("Answer the open request to remove an image.");
  return problems;
}
