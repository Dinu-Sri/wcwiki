import { db } from "@/lib/db";
import type { PublishedProfile } from "./published";

export type LivePage = {
  slug: string;
  profile: PublishedProfile;
  firstPublishedAt: Date;
  publishedAt: Date;
  claimable: boolean;
  paintings: { title: string; slug: string; year: number | null }[];
};

/** The page visitors see, or null when this artist has none. */
export async function loadPublished(slug: string): Promise<LivePage | null> {
  const artist = await db.artist.findUnique({
    where: { slug },
    select: {
      connectedUserId: true,
      paintings: { select: { title: true, slug: true, year: true }, orderBy: [{ year: "asc" }, { title: "asc" }] },
      profile: {
        select: {
          published: true, firstPublishedAt: true, publishedAt: true, images: { where: { hiddenAt: null }, select: { id: true } },
        },
      },
    },
  });
  const profile = artist?.profile;
  if (!artist || !profile?.published || !profile.publishedAt) return null;

  // A removed image must go at once, without waiting for the next publish.
  const visible = new Set(profile.images.map((image) => image.id));
  const copy = profile.published as unknown as PublishedProfile;
  return {
    slug,
    profile: { ...copy, images: copy.images.filter((image) => visible.has(image.id)) },
    firstPublishedAt: profile.firstPublishedAt ?? profile.publishedAt,
    publishedAt: profile.publishedAt,
    claimable: copy.kind === "LIVING" && !artist.connectedUserId,
    paintings: artist.paintings,
  };
}
