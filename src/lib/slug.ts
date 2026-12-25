import { db } from "@/lib/db";
import { slugify } from "@/lib/utils";

/**
 * Generate a URL-safe slug from a string.
 * Ensures uniqueness in the specified model table.
 */
export async function generateSlug(
  text: string,
  model: "artist" | "artistProfile" | "painting" | "article" | "paintingReference" | "referenceCategory"
): Promise<string> {
  const base = slugify(text).slice(0, 80);

  const slug = base || "untitled";
  let counter = 0;

  while (true) {
    const candidate = counter === 0 ? slug : `${slug}-${counter}`;

    let exists: unknown = null;
    if (model === "artist") {
      exists = await db.artist.findUnique({ where: { slug: candidate } });
    } else if (model === "artistProfile") {
      exists =
        (await db.artist.findUnique({ where: { slug: candidate } })) ||
        (await db.artistProfile.findUnique({ where: { slug: candidate } }));
    } else if (model === "painting") {
      exists = await db.painting.findUnique({ where: { slug: candidate } });
    } else if (model === "article") {
      exists = await db.article.findUnique({ where: { slug: candidate } });
    } else if (model === "paintingReference") {
      exists = await db.paintingReference.findUnique({ where: { slug: candidate } });
    } else {
      exists = await db.referenceCategory.findUnique({ where: { slug: candidate } });
    }

    if (!exists) return candidate;
    counter++;
  }
}
