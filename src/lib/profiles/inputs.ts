import { EvidenceStance, SourceLevel } from "@prisma/client";
import { isHttpUrl } from "@/lib/editable-fields";
import { Refusal } from "./staff";

export type Input = Record<string, unknown>;

export function allowOnly(input: Input, names: readonly string[]) {
  const unknown = Object.keys(input).find((name) => !names.includes(name));
  if (unknown) throw new Refusal(400, `Unknown field: ${unknown}`);
}

export function text(input: Input, name: string, label: string, limit = 300): string | null {
  const value = input[name];
  if (value === undefined || value === null) return null;
  if (typeof value !== "string" || value.length > limit) throw new Refusal(400, `${label} is not valid`);
  return value.trim() || null;
}

export function requiredText(input: Input, name: string, label: string, limit?: number): string {
  const value = text(input, name, label, limit);
  if (!value) throw new Refusal(400, `${label} is required`);
  return value;
}

export function webAddress(input: Input, name: string, label: string) {
  const value = text(input, name, label, 1000);
  if (value && !isHttpUrl(value)) throw new Refusal(400, `${label} must start with http:// or https://`);
  return value;
}

export const SOURCE_FIELDS = [
  "level", "title", "publisher", "author", "url", "isbn", "archivedUrl", "publishedOn", "readAt", "originGroup",
] as const;

export function parseSource(input: Input) {
  allowOnly(input, SOURCE_FIELDS);
  const level = Object.values(SourceLevel).find((item) => item === input.level);
  if (!level) throw new Refusal(400, "Choose the kind of source");

  const readAt = new Date(typeof input.readAt === "string" ? input.readAt : NaN);
  if (Number.isNaN(readAt.getTime())) throw new Refusal(400, "Give the date you read the source");

  const source = {
    level,
    title: requiredText(input, "title", "Title"),
    publisher: text(input, "publisher", "Publisher"),
    author: text(input, "author", "Author"),
    url: webAddress(input, "url", "Web address"),
    isbn: text(input, "isbn", "ISBN", 20),
    archivedUrl: webAddress(input, "archivedUrl", "Archived copy"),
    publishedOn: text(input, "publishedOn", "Published", 100),
    readAt,
    originGroup: text(input, "originGroup", "Same text as", 100)?.toLowerCase() ?? null,
  };
  if (!source.url && !source.isbn) throw new Refusal(400, "Give a web address or an ISBN");
  return source;
}

export function parseEvidence(input: Input) {
  allowOnly(input, ["sourceId", "stance", "quote", "locator", "originalRecord", "otherValue"]);
  const stance = Object.values(EvidenceStance).find((item) => item === input.stance);
  if (!stance) throw new Refusal(400, "Say if the source supports or contradicts the fact");
  return {
    sourceId: requiredText(input, "sourceId", "Source"),
    stance,
    quote: requiredText(input, "quote", "Quote"),
    locator: text(input, "locator", "Page"),
    originalRecord: input.originalRecord === true,
    otherValue: text(input, "otherValue", "What it says instead"),
  };
}
