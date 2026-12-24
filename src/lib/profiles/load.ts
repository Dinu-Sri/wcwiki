import type { Prisma, ProfileImage } from "@prisma/client";
import { db } from "@/lib/db";
import { type ArtistPart, joinArtist, partOf, type Workshop } from "./artist-part";
import { addMissingSmallCopies } from "./images";
import { loadFull } from "./publish";
import { buildPublished, publicImage, type PublishedProfile } from "./published";
import { lastChange } from "./wording";

export type LivePage = {
  slug: string;
  profile: PublishedProfile;
  firstPublishedAt: Date;
  /** When staff last reviewed the page. */
  publishedAt: Date;
  /** The last change visitors can see, by staff or by the artist. */
  updatedAt: Date;
  claimable: boolean;
  /** Who keeps the page, once staff have checked who they are. */
  owner: "artist" | "representative" | null;
  statement: string;
  workshops: Workshop[];
  contact: ArtistPart["contact"];
  paintings: { title: string; slug: string; year: number | null }[];
};

const paintingOrder = [{ position: "asc" }, { createdAt: "asc" }] satisfies Prisma.ProfileImageOrderByWithRelationInput[];
const pageArtist = {
  connectedUserId: true,
  artistClaims: { where: { status: "APPROVED" }, select: { userId: true, proof: true } },
  paintings: { select: { title: true, slug: true, year: true }, orderBy: [{ year: "asc" }, { title: "asc" }] },
} satisfies Prisma.ArtistSelect;
type PageArtist = Prisma.ArtistGetPayload<{ select: typeof pageArtist }>;
type Keeper = { artistPart: Prisma.JsonValue; artistPartBy: string | null; artistPartAt: Date | null };

/** Everything on the page that depends on who keeps it. */
function kept(copy: PublishedProfile, publishedAt: Date, artist: PageArtist | null, profile: Keeper, images: ProfileImage[]) {
  const ownerId = artist?.connectedUserId ?? null;
  const own = images.filter((image) => image.artistUserId && image.artistUserId === ownerId && !image.removedAt && !image.hiddenAt);
  const proof = artist?.artistClaims.find((claim) => claim.userId === ownerId)?.proof;
  return {
    ...joinArtist(copy, partOf(profile, ownerId), own.map(publicImage)),
    owner: !ownerId ? null : proof === "REPRESENTATIVE" ? "representative" as const : "artist" as const,
    claimable: copy.kind === "LIVING" && !ownerId,
    updatedAt: lastChange(publishedAt, ownerId ? profile.artistPartAt : null),
    paintings: artist?.paintings ?? [],
  };
}

/** The page visitors see, or null when this artist has none. */
export async function loadPublished(slug: string): Promise<LivePage | null> {
  const artist = await db.artist.findUnique({
    where: { slug },
    select: {
      ...pageArtist,
      profile: {
        select: {
          published: true, firstPublishedAt: true, publishedAt: true, artistPart: true, artistPartBy: true, artistPartAt: true,
          images: { where: { hiddenAt: null }, orderBy: paintingOrder },
        },
      },
    },
  });
  const profile = artist?.profile;
  if (!artist || !profile?.published || !profile.publishedAt) return null;

  // A removed image must go at once, without waiting for the next publish.
  const visible = new Set(profile.images.map((image) => image.id));
  const copy = profile.published as unknown as PublishedProfile;
  const { publishedAt, firstPublishedAt, images } = profile;
  const shown = { ...copy, images: copy.images.filter((image) => visible.has(image.id)) };
  return { slug, publishedAt, firstPublishedAt: firstPublishedAt ?? publishedAt, ...kept(shown, publishedAt, artist, profile, images) };
}

/** What the page would look like if it were published now. For staff only. */
export async function loadPreview(id: string): Promise<LivePage> {
  const full = await db.$transaction((tx) => loadFull(tx, id));
  await addMissingSmallCopies(full.images);
  const artist = full.artistId ? await db.artist.findUnique({ where: { id: full.artistId }, select: pageArtist }) : null;
  const own = await db.profileImage.findMany({ where: { profileId: id, artistUserId: { not: null } }, orderBy: paintingOrder });
  const now = new Date();
  return { slug: full.slug, publishedAt: now, firstPublishedAt: full.firstPublishedAt ?? now, ...kept(buildPublished(full), now, artist, full, own) };
}
