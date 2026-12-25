import { db } from "@/lib/db";
import type { PublishedProfile } from "./published";

export type ListedPainting = { id: string; title: string; year: number | null; artist: string; image: string; href: string; credit: string | null };

/** Where a painting is on its artist's page. */
export const paintingAnchor = (id: string) => `painting-${id}`;

/**
 * The paintings of live artist pages that may stand in the painting list: free images, and
 * credited ones with their copyright line. What an artist gave or permitted stays on their page.
 */
export async function listedPaintings(): Promise<ListedPainting[]> {
  const profiles = await db.artistProfile.findMany({
    where: { publishedAt: { not: null }, artistId: { not: null } },
    // Read from the live table, so that a removed image goes at once.
    select: {
      published: true, artist: { select: { slug: true, connectedUserId: true } },
      images: { where: { hiddenAt: null, removedAt: null, role: "PAINTING" }, select: { id: true, right: true, artistUserId: true } },
    },
  });
  return profiles.flatMap(({ published, artist, images }) => {
    const copy = published as unknown as PublishedProfile | null;
    // Their page drops credited paintings once the artist shows their own, so the list does too.
    const own = images.some((image) => image.artistUserId && image.artistUserId === artist?.connectedUserId);
    const rights = ["PUBLIC_DOMAIN", "OPEN_LICENCE", ...(own ? [] : ["COMMENTARY"])];
    const listed = new Set(images.filter((image) => rights.includes(image.right)).map((image) => image.id));
    if (!copy || !artist) return [];
    return copy.images.filter((image) => listed.has(image.id)).map((image) => ({
      id: image.id, title: image.title, year: image.year, artist: copy.name, image: image.smallUrl ?? image.url,
      href: `/artists/${artist.slug}#${paintingAnchor(image.id)}`, credit: image.right === "COMMENTARY" ? image.credit : null,
    }));
  });
}
