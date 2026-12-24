export type BiographySection = { heading: string; text: string };
export type ProfileQuestion = { question: string; answer: string };

const MAX_PARTS = 12;

/** Written text points to a source as [source:<id>]. */
export function sourceIdsIn(text: string): string[] {
  return [...new Set([...text.matchAll(/\[source:([^\]\s]+)\]/g)].map((match) => match[1]))];
}

function parseParts<K extends string>(input: unknown, limits: Record<K, number>): Record<K, string>[] | null {
  if (!Array.isArray(input) || input.length > MAX_PARTS) return null;
  const names = Object.keys(limits) as K[];
  const parts: Record<K, string>[] = [];
  for (const item of input) {
    if (typeof item !== "object" || item === null || Object.keys(item).length !== names.length) return null;
    const part = {} as Record<K, string>;
    for (const name of names) {
      const text = (item as Record<string, unknown>)[name];
      if (typeof text !== "string" || !text.trim() || text.length > limits[name]) return null;
      part[name] = text.trim();
    }
    parts.push(part);
  }
  return parts;
}

export const parseBiography = (input: unknown): BiographySection[] | null =>
  parseParts(input, { heading: 200, text: 10000 });

export const parseQuestions = (input: unknown): ProfileQuestion[] | null =>
  parseParts(input, { question: 300, answer: 2000 });
