import { db } from "@/lib/db";
import type { PublishedProfile } from "./published";

export type ListedPainting = { id: string; title: string; year: number | null; artist: string; image: string; href: string };

/** Where a painting is on its artist's page. */
export const paintingAnchor = (id: string) => `painting-${id}`;

/**
 * The paintings of live artist pages that may stand in the painting list. Only free
 * images qualify: the others may be shown on the artist's own page and nowhere else.
 */
export async function listedPaintings(): Promise<ListedPainting[]> {
  const profiles = await db.artistProfile.findMany({
    where: { publishedAt: { not: null }, artistId: { not: null } },
    // Read from the live table, so that a removed image goes at once.
    select: {
      published: true, artist: { select: { slug: true } },
      images: { where: { hiddenAt: null, removedAt: null, role: "PAINTING", right: { in: ["PUBLIC_DOMAIN", "OPEN_LICENCE"] } }, select: { id: true } },
    },
  });
  return profiles.flatMap(({ published, artist, images }) => {
    const copy = published as unknown as PublishedProfile | null;
    const free = new Set(images.map((image) => image.id));
    if (!copy || !artist) return [];
    return copy.images.filter((image) => free.has(image.id)).map((image) => ({
      id: image.id, title: image.title, year: image.year, artist: copy.name, image: image.smallUrl ?? image.url,
      href: `/artists/${artist.slug}#${paintingAnchor(image.id)}`,
    }));
  });
}
