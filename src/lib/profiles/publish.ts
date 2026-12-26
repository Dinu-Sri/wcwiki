import { type Artist, Prisma } from "@prisma/client";
import { removeArtist, syncArtist } from "@/lib/search/sync";
import { db } from "@/lib/db";
import { partOf, withArtistLinks } from "./artist-part";
import { addMissingSmallCopies, deleteProfileImages, replacedFiles } from "./images";
import { buildPublished, type FullProfile, fullProfile, type PublishedProfile, publishProblems } from "./published";
import { recordChange, Refusal, changeProfile } from "./staff";
import { ofKind, plainText } from "./wording";

type Tx = Prisma.TransactionClient;

/** The Artist fields publishing writes. Lists, search and the mobile app read them. */
const ARTIST_FIELDS = ["name", "bio", "nationality", "birthYear", "deathYear", "website", "socialLinks", "image"] as const;
type ArtistFields = Pick<Artist, (typeof ARTIST_FIELDS)[number]>;
type Before = ArtistFields | { created: true };

const EMPTY: Omit<ArtistFields, "name"> = {
  bio: null, nationality: null, birthYear: null, deathYear: null, website: null, socialLinks: null, image: null,
};

export async function loadFull(tx: Tx, id: string): Promise<FullProfile> {
  const profile = await tx.artistProfile.findUnique({ where: { id }, include: fullProfile });
  if (!profile) throw new Refusal(404, "Profile not found");
  const openRemovals = await tx.profileReport.count({ where: { profileId: id, kind: "REMOVE_IMAGE", status: "OPEN" } });
  return { ...profile, openRemovals };
}

/** Links for lists, search and the mobile app. */
export function linkFields(copy: PublishedProfile) {
  const links = Object.fromEntries(ofKind(copy, "LINK").map((fact) => [String(fact.value.platform), String(fact.value.url)]));
  const { website = null, ...socialLinks } = links;
  return { website: website as string | null, socialLinks };
}

function artistFields(copy: PublishedProfile) {
  const value = (kind: "NATIONALITY" | "BIRTH" | "DEATH") => ofKind(copy, kind)[0]?.value;
  const year = (kind: "BIRTH" | "DEATH") => {
    const date = value(kind)?.date;
    return date ? Number(String(date).slice(0, 4)) : null;
  };
  // A permission or a credited portrait covers the artist's page only, not every list on the site.
  const portrait = copy.images.find((image) => image.role === "PORTRAIT" && !["PERMITTED", "COMMENTARY"].includes(image.right))?.url;
  return {
    name: copy.name,
    bio: [copy.summary, ...copy.biography.map((section) => section.text)].map(plainText).join("\n\n"),
    nationality: value("NATIONALITY") ? String(value("NATIONALITY")!.text) : null,
    birthYear: year("BIRTH"),
    deathYear: year("DEATH"),
    ...linkFields(copy),
    ...(portrait && { image: portrait }),
  };
}

const forDatabase = ({ socialLinks, ...fields }: ArtistFields) => ({
  ...fields, socialLinks: socialLinks === null ? Prisma.DbNull : (socialLinks as Prisma.InputJsonValue),
});

/** Search is a copy. If it is down, the page is still published and the next reindex catches up. */
export async function updateSearch(work: () => Promise<unknown>) {
  try {
    await work();
  } catch (error) {
    console.error("[profiles] search was not updated", error);
  }
}

export async function publishProfile(id: string, userId: string, seen: unknown) {
  await addMissingSmallCopies(await db.profileImage.findMany({ where: { profileId: id } }));
  const { unused, ...result } = await changeProfile(id, async (tx, profile) => {
    if (profile.state !== "IN_REVIEW") throw new Refusal(409, "Send this profile to review first");
    if (seen !== profile.updatedAt.toISOString()) {
      throw new Refusal(409, "This profile changed after you opened it. Check it again, then publish it.");
    }
    const full = await loadFull(tx, id);
    const problems = publishProblems(full);
    if (problems.length) throw new Refusal(409, "This profile is not ready to publish", problems);

    const copy = buildPublished(full);
    const fields = artistFields(copy);
    let { artistId } = profile;
    let before: Before;
    if (artistId) {
      const artist = await tx.artist.findUniqueOrThrow({ where: { id: artistId } });
      if (copy.kind === "HISTORICAL" && artist.connectedUserId) {
        throw new Refusal(409, "An artist keeps this page, and only staff keep historical pages. End the verification first.");
      }
      before = Object.fromEntries(ARTIST_FIELDS.map((name) => [name, artist[name]])) as ArtistFields;
      // Lists show the links the artist chose, as the page does.
      const links = linkFields(withArtistLinks(copy, partOf(profile, artist.connectedUserId)));
      await tx.artist.update({ where: { id: artistId }, data: { ...fields, ...links } });
    } else {
      // The address was free when the draft began, but an artist may have been added since.
      if (await tx.artist.findUnique({ where: { slug: profile.slug } })) {
        throw new Refusal(409, "Another artist already uses this address");
      }
      artistId = (await tx.artist.create({ data: { ...fields, slug: profile.slug } })).id;
      before = { created: true };
    }

    const now = new Date();
    await tx.artistProfile.update({
      where: { id },
      data: {
        artistId, state: "PUBLISHED", published: copy, publishedAt: now, firstPublishedAt: profile.firstPublishedAt ?? now,
        ...(profile.artistBefore === null && { artistBefore: before as Prisma.InputJsonValue }),
      },
    });
    await recordChange(tx, { profileId: id, userId, action: "publish", target: "profile", after: copy });
    return { id, artistId, slug: profile.slug, unused: replacedFiles(profile.published, full.images) };
  });
  await deleteProfileImages(unused);
  await updateSearch(() => syncArtist(result.artistId));
  return result;
}

export async function takeDownProfile(id: string, userId: string, reason: string) {
  const { artistId, removed, unused } = await changeProfile(id, async (tx, profile) => {
    if (!profile.published) throw new Refusal(409, "This profile is not published");
    const before = profile.artistBefore as Before | null;
    const earlier = before && !("created" in before) ? before : null;
    const artist = profile.artistId
      ? await tx.artist.findUnique({ where: { id: profile.artistId }, include: { _count: { select: { paintings: true, artistClaims: true } } } })
      : null;

    let removed = false;
    if (artist && before && !earlier) {
      removed = !artist._count.paintings && !artist._count.artistClaims && !artist.connectedUserId;
      if (removed) await tx.artist.delete({ where: { id: artist.id } });
      else await tx.artist.update({ where: { id: artist.id }, data: forDatabase({ ...EMPTY, name: artist.name }) });
    } else if (artist && earlier) {
      await tx.artist.update({ where: { id: artist.id }, data: forDatabase(earlier) });
    }
    await tx.artistProfile.update({
      where: { id }, data: { state: "DRAFT", published: Prisma.DbNull, publishedAt: null, artistBefore: Prisma.DbNull },
    });
    await recordChange(tx, { profileId: id, userId, action: "take down", target: "profile", before: profile.published, after: { reason } });
    const images = await tx.profileImage.findMany({ where: { profileId: id }, select: { id: true, url: true } });
    return { artistId: artist?.id, removed, unused: replacedFiles(profile.published, images) };
  });
  await deleteProfileImages(unused);
  if (artistId) await updateSearch(() => (removed ? removeArtist(artistId) : syncArtist(artistId)));
  return { id };
}
