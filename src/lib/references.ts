import { randomInt } from "crypto";
import type { PaintingReference } from "@prisma/client";
import { db } from "@/lib/db";
import { Refusal } from "@/lib/profiles/staff";
import { REFERENCE_CATEGORIES, REFERENCE_COUNTRIES } from "@/lib/reference-taxonomy";
import { generateSlug } from "@/lib/slug";

export async function generateReferenceShortCode() {
  const chars = "23456789ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz";

  for (let attempt = 0; attempt < 12; attempt++) {
    let code = "";
    for (let index = 0; index < 5; index++) {
      code += chars[randomInt(chars.length)];
    }
    const existing = await db.paintingReference.findFirst({
      where: { shortCode: code },
      select: { id: true },
    });
    if (!existing) return code;
  }

  throw new Error("Could not create a unique reference short code");
}

export async function resolveCategory(name: string) {
  const cleaned = name.trim().slice(0, 80);
  if (!cleaned) return null;

  const existing = await db.referenceCategory.findFirst({
    where: { name: { equals: cleaned, mode: "insensitive" } },
  });
  if (existing) return existing;

  const slug = await generateSlug(cleaned, "referenceCategory");
  return db.referenceCategory.create({
    data: {
      name: cleaned,
      slug,
    },
  });
}

/** The credit people copy when they use a photo. It names the photographer, as CC BY asks. */
export const referenceCredit = (photographer: string, address: string) =>
  `Photo by ${photographer}, from wcWIKI (${address}), CC BY 4.0`;

type Details = Pick<PaintingReference, "title" | "description" | "tags" | "country" | "city" | "takenAt" | "attributionName" | "attributionUrl"> & { category: string };

const LONGEST = { title: 100, description: 1200, city: 120, credit: 120 } as const;

function textIn(body: Record<string, unknown>, name: keyof typeof LONGEST, needed: boolean) {
  const value = body[name] ?? "";
  if (typeof value !== "string") throw new Refusal(400, `${name} must be text`);
  const text = value.trim();
  if (needed && !text) throw new Refusal(400, `Give ${name}`);
  if (text.length > LONGEST[name]) throw new Refusal(400, `${name} can have ${LONGEST[name]} characters at most`);
  return text || null;
}

function oneOf(list: readonly string[], value: unknown, name: string) {
  if (typeof value !== "string" || !list.includes(value)) throw new Refusal(400, `${name} must be one of: ${list.join(", ")}`);
  return value;
}

function tagsIn(value: unknown) {
  if (!Array.isArray(value) || !value.every((tag) => typeof tag === "string")) throw new Refusal(400, "tags must be a list of words");
  const tags = [...new Set(value.map((tag: string) => tag.trim().toLowerCase()).filter(Boolean))];
  if (tags.length > 20 || tags.some((tag) => tag.length > 36)) throw new Refusal(400, "Give 20 tags at most, each of 36 characters at most");
  return tags;
}

function dayIn(value: unknown) {
  if (value === null || value === "") return null;
  const day = typeof value === "string" && /^\d{4}-\d{2}-\d{2}$/.test(value) ? new Date(`${value}T00:00:00.000Z`) : null;
  if (!day || Number.isNaN(day.getTime()) || day.toISOString().slice(0, 10) !== value || day > new Date()) {
    throw new Refusal(400, "takenAt must be a past date such as 2024-04-22");
  }
  return day;
}

function linkIn(value: unknown) {
  if (value === null || value === "") return null;
  const link = typeof value === "string" && value.length <= 300 && URL.canParse(value) ? new URL(value) : null;
  if (!link || !["http:", "https:"].includes(link.protocol)) throw new Refusal(400, "creditUrl must be a web address");
  return link.toString();
}

/** Checks what a publisher sends. A new photo needs a title, category and credit; a change may name any one thing. */
export function readDetails(body: Record<string, unknown>, isNew: boolean): Partial<Details> {
  const has = (name: string) => isNew || body[name] !== undefined;
  return {
    ...(has("title") && { title: textIn(body, "title", true)! }),
    ...(has("credit") && { attributionName: textIn(body, "credit", true) }),
    ...(has("category") && { category: oneOf(REFERENCE_CATEGORIES, body.category, "category") }),
    ...(has("description") && { description: textIn(body, "description", false) }),
    ...(has("city") && { city: textIn(body, "city", false) }),
    ...(has("country") && { country: body.country ? oneOf(REFERENCE_COUNTRIES, body.country, "country") : null }),
    ...(has("tags") && { tags: tagsIn(body.tags ?? []) }),
    ...(has("takenAt") && { takenAt: dayIn(body.takenAt ?? null) }),
    ...(has("creditUrl") && { attributionUrl: linkIn(body.creditUrl ?? null) }),
  };
}
