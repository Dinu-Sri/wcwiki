import type { Artist, Painting } from "@prisma/client";
import { db } from "@/lib/db";
import type { Picture } from "@/lib/browse";
import { flagOf } from "@/lib/flags";
import { listedPaintings, pictureOf } from "@/lib/profiles/listed";

type Row = Painting & { artist: Pick<Artist, "id" | "name" | "slug" | "nationality"> };

const recordPicture = (row: Row, flag: Picture["flag"]): Picture => ({
  id: row.id, title: row.title, year: row.year, artist: row.artist.name, artistSlug: row.artist.slug,
  image: row.images[0] ?? null, full: row.images[0] ?? null, href: `/paintings/${row.slug}`,
  credit: null, creditLine: row.attribution ?? "", note: row.description ?? "", flag,
});

/** Every painting visitors may see in lists, or those of one artist: the painting records and those on artist pages. */
export async function allPictures(locale: string, artistId?: string): Promise<Picture[]> {
  const [rows, listed] = await Promise.all([
    db.painting.findMany({ where: artistId ? { artistId } : {}, include: { artist: true }, orderBy: { title: "asc" } }),
    listedPaintings(artistId ? [artistId] : undefined),
  ]);
  const translations = locale === "en" || !rows.length ? [] : await db.translation.findMany({
    where: { entityType: "PAINTING", entityId: { in: rows.map((row) => row.id) }, locale, field: { in: ["title", "description"] }, status: "APPROVED" },
  });
  const translated = new Map(translations.map(({ entityId, field, value }) => [`${entityId}:${field}`, value]));
  // The page of an artist knows their country better than the older record.
  const flags = new Map(listed.map((painting) => [painting.artistId, painting.flag]));
  return [
    ...rows.map((row) => recordPicture({
      ...row, title: translated.get(`${row.id}:title`) || row.title, description: translated.get(`${row.id}:description`) || row.description,
    }, flags.get(row.artistId) ?? flagOf([], row.artist.nationality))),
    ...listed.map(pictureOf),
  ];
}
