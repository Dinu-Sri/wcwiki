import { db } from "@/lib/db";
import { type FlagInfo, flagOf } from "@/lib/flags";
import type { PublishedProfile } from "./published";
import { plainText } from "./wording";

export type ListedPainting = {
  id: string; title: string; year: number | null; artistId: string; artist: string; image: string; href: string; credit: string | null; about: string;
};
type Pictures = { portrait: string | null; paintings: ListedPainting[]; facts: PublishedProfile["facts"] };

/** Where a painting is on its artist's page. */
export const paintingAnchor = (id: string) => `painting-${id}`;

/**
 * What lists and search may show from live artist pages: free images, and credited ones.
 * What an artist gave or permitted stays on their page.
 */
async function livePictures(artistIds?: string[]): Promise<Map<string, Pictures>> {
  const profiles = await db.artistProfile.findMany({
    where: { publishedAt: { not: null }, artistId: artistIds ? { in: artistIds } : { not: null } },
    // Read from the live table, so that a removed image goes at once.
    select: {
      artistId: true, published: true, artist: { select: { slug: true, connectedUserId: true } },
      images: { where: { hiddenAt: null, removedAt: null }, select: { id: true, role: true, right: true, artistUserId: true } },
    },
  });
  return new Map(profiles.flatMap(({ artistId, published, artist, images }) => {
    const copy = published as unknown as PublishedProfile | null;
    if (!copy?.images || !artist || !artistId) return [];
    // Their page drops credited paintings once the artist shows their own, so the list does too.
    const own = images.some((image) => image.artistUserId && image.artistUserId === artist.connectedUserId);
    const allowed = new Set(images.filter(({ role, right }) =>
      ["PUBLIC_DOMAIN", "OPEN_LICENCE"].includes(right) || (right === "COMMENTARY" && (role === "PORTRAIT" || !own))).map((image) => image.id));
    const shown = copy.images.filter((image) => allowed.has(image.id));
    const portrait = shown.find((image) => image.role === "PORTRAIT");
    const paintings = shown.filter((image) => image.role === "PAINTING").map((image) => ({
      id: image.id, title: image.title, year: image.year, artistId, artist: copy.name, image: image.smallUrl ?? image.url,
      href: `/artists/${artist.slug}#${paintingAnchor(image.id)}`, credit: image.right === "COMMENTARY" ? image.credit : null,
      about: plainText(image.note ?? ""),
    }));
    return [[artistId, { portrait: portrait?.smallUrl ?? portrait?.url ?? null, paintings, facts: copy.facts ?? [] }] as const];
  }));
}

export const listedPaintings = async (artistIds?: string[]) =>
  [...(await livePictures(artistIds)).values()].flatMap(({ paintings }) => paintings);

/** Add the photo, the flag and the number of paintings on their page to artists from the database. */
export async function withPictures<T extends { id: string; image: string | null; nationality?: string | null }>(artists: T[]) {
  const pictures = artists.length ? await livePictures(artists.map((artist) => artist.id)) : new Map<string, Pictures>();
  return artists.map((artist) => {
    const { portrait = null, paintings = [], facts = [] } = pictures.get(artist.id) ?? {};
    return { ...artist, photo: portrait ?? artist.image, pagePaintings: paintings.length, flag: flagOf(facts, artist.nationality) as FlagInfo | null };
  });
}

type Hit = Record<string, unknown>;

/** The index is a copy, so what it says about an image is checked before anyone sees it. */
export async function withLiveArtistPhotos(hits: Hit[]) {
  const artists = await withPictures(hits.map((hit) => ({ id: String(hit.id), image: (hit.image as string) || null, nationality: hit.nationality as string | null })));
  return hits.map((hit, index) => ({ ...hit, image: artists[index].photo, flag: artists[index].flag }));
}

/** Paintings from artist pages carry an "href". Those no longer shown there are left out. */
export async function onlyLivePaintings(hits: Hit[]) {
  const artistIds = [...new Set(hits.filter((hit) => hit.href).map((hit) => String(hit.artistId)))];
  if (!artistIds.length) return hits;
  const live = new Map((await listedPaintings(artistIds)).map((painting) => [painting.id, painting]));
  return hits.flatMap((hit): Hit[] => {
    if (!hit.href) return [hit];
    const painting = live.get(String(hit.id));
    return painting ? [{ ...hit, image: painting.image, href: painting.href, credit: painting.credit }] : [];
  });
}
