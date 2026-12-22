import type { EntityType } from "@prisma/client";

type FieldKind = "requiredText" | "text" | "url" | "stringList" | "links" | "references" | "images";

// Only these fields can change through edit proposals. Ownership, status,
// slugs and IDs are deliberately absent.
const EDITABLE_FIELDS: Record<EntityType, Record<string, FieldKind>> = {
  ARTIST: {
    name: "requiredText",
    bio: "text",
    nationality: "text",
    styles: "stringList",
    website: "url",
    socialLinks: "links",
    references: "references",
  },
  PAINTING: {
    title: "requiredText",
    description: "text",
    medium: "text",
    surface: "text",
    tags: "stringList",
    images: "images",
  },
  ARTICLE: {
    title: "requiredText",
    body: "requiredText",
    excerpt: "text",
    tags: "stringList",
    references: "references",
  },
};

export type ParsedEdit = { ok: true; value: unknown } | { ok: false; error: string };

export function isHttpUrl(value: unknown): value is string {
  if (typeof value !== "string") return false;
  try {
    return ["http:", "https:"].includes(new URL(value).protocol);
  } catch {
    return false;
  }
}

function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

export function parseEdit(entityType: EntityType, field: unknown, newValue: unknown): ParsedEdit {
  const fields = EDITABLE_FIELDS[entityType];
  if (typeof field !== "string" || !fields || !Object.hasOwn(fields, field)) {
    return { ok: false, error: "This field cannot be edited" };
  }
  if (newValue !== null && newValue !== undefined && typeof newValue !== "string") {
    return { ok: false, error: `Invalid value for ${field}` };
  }

  const kind = fields[field];
  const text = newValue ?? null;
  const invalid: ParsedEdit = { ok: false, error: `Invalid value for ${field}` };

  if (kind === "requiredText") return text?.trim() ? { ok: true, value: text } : invalid;
  if (kind === "text") return { ok: true, value: text };
  if (kind === "url") {
    if (!text) return { ok: true, value: null };
    return isHttpUrl(text) ? { ok: true, value: text } : invalid;
  }

  let parsed: unknown;
  try {
    parsed = text ? JSON.parse(text) : kind === "links" ? {} : [];
  } catch {
    return invalid;
  }

  if (kind === "links") {
    const valid =
      isPlainObject(parsed) && Object.values(parsed).every((url) => url === "" || isHttpUrl(url));
    return valid ? { ok: true, value: parsed } : invalid;
  }

  if (!Array.isArray(parsed)) return invalid;
  const valid =
    kind === "references"
      ? parsed.every((ref) => isPlainObject(ref) && (!ref.url || isHttpUrl(ref.url)))
      : kind === "images"
        ? parsed.every(
            (url) => typeof url === "string" && (/^\/uploads\//.test(url) || isHttpUrl(url))
          )
        : parsed.every((item) => typeof item === "string");
  return valid ? { ok: true, value: parsed } : invalid;
}
