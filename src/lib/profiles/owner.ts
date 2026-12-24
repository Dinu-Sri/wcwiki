import { type ArtistProfile, Prisma } from "@prisma/client";
import { rateLimit } from "@/lib/community";
import { db } from "@/lib/db";
import { syncArtist } from "@/lib/search/sync";
import { type ArtistPart, EMPTY_PART, MAX_ARTIST_PAINTINGS, parseArtistPart, partOf, withArtistLinks } from "./artist-part";
import { canBeCover, COVER_MIN_WIDTH, deleteProfileImage, parseImageDetails, smallImageUrl } from "./images";
import { linkFields, updateSearch } from "./publish";
import type { PublishedProfile } from "./published";
import { memberRoute, recordChange, Refusal } from "./staff";
import { readImageFile, storeImageFile } from "./upload";
import { formatDate } from "./wording";

type Tx = Prisma.TransactionClient;
export type Owner = { userId: string; profileId: string; artistId: string; name: string; slug: string };

const CHANGES_PER_HOUR = 60;
/** Removed paintings stay on the disk for a while, so that a mistake can be undone. */
const KEEP_REMOVED_DAYS = 30;
const KEEP_REMOVED_COUNT = 24;

/** The page comes from the account. Nothing in a request can choose another one. */
export function ownerRoute(work: (owner: Owner) => Promise<unknown>, status = 200) {
  return memberRoute(async ({ id: userId }) => {
    const artist = await db.artist.findUnique({
      where: { connectedUserId: userId }, select: { id: true, name: true, slug: true, profile: { select: { id: true, publishedAt: true } } },
    });
    if (!artist) throw new Refusal(403, "Your account does not keep an artist page");
    if (!artist.profile?.publishedAt) throw new Refusal(409, "wcWIKI staff have not published your page. You can edit it once they do.");
    return work({ userId, profileId: artist.profile.id, artistId: artist.id, name: artist.name, slug: artist.slug });
  }, status);
}

type Change = { action: string; target: string; before?: unknown; after?: unknown };

/**
 * Change the artist's part of one page. Staff drafts and reviews go on as if
 * nothing happened, so "updatedAt" stays as it was.
 */
async function changePart<T>(
  profileId: string, userId: string, ownerId: string | null,
  work: (tx: Tx, profile: ArtistProfile, ownerId: string) => Promise<{ change: Change; result: T; part?: ArtistPart }>
): Promise<T> {
  const { result, artistId } = await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "ArtistProfile" WHERE "id" = ${profileId} FOR UPDATE`;
    const profile = await tx.artistProfile.findUnique({ where: { id: profileId }, include: { artist: { select: { id: true, connectedUserId: true } } } });
    const { artist, ...row } = profile ?? { artist: null };
    const keeper = artist?.connectedUserId;
    if (!artist || !keeper || (ownerId && keeper !== ownerId)) throw new Refusal(403, "This account does not keep the page now");
    const { change, result, part } = await work(tx, row as ArtistProfile, keeper);
    const data = { artistPartAt: new Date(), updatedAt: (row as ArtistProfile).updatedAt };
    await tx.artistProfile.update({
      where: { id: profileId }, data: part ? { ...data, artistPart: part as unknown as Prisma.InputJsonValue, artistPartBy: keeper } : data,
    });
    if (part) await refreshLinks(tx, artist.id);
    await recordChange(tx, { profileId, userId, artistUserId: keeper, ...change });
    return { result, artistId: part ? artist.id : null };
  });
  if (artistId) await updateSearch(() => syncArtist(artistId));
  return result;
}

/** Copy the links the page shows to the artist's row, which lists and the mobile app read. */
export async function refreshLinks(tx: Tx, artistId: string) {
  const artist = await tx.artist.findUniqueOrThrow({
    where: { id: artistId }, select: { connectedUserId: true, profile: { select: { published: true, artistPart: true, artistPartBy: true } } },
  });
  if (!artist.profile?.published) return;
  const copy = artist.profile.published as unknown as PublishedProfile;
  await tx.artist.update({ where: { id: artistId }, data: linkFields(withArtistLinks(copy, partOf(artist.profile, artist.connectedUserId))) });
}

export function countChange({ userId }: Owner) {
  if (!rateLimit(`my-page:${userId}`, CHANGES_PER_HOUR, 60 * 60 * 1000)) {
    throw new Refusal(429, "You have made many changes this hour. Try again later.");
  }
}

function readPart(input: unknown) {
  const parsed = parseArtistPart(input);
  if (!parsed.ok) throw new Refusal(400, parsed.error);
  return parsed.value;
}
const same = (a: ArtistPart, b: ArtistPart) => JSON.stringify(a) === JSON.stringify(b);

/** "before" is the part the artist started from, so an older tab cannot save over newer words. */
export async function savePart(owner: Owner, input: unknown, started: unknown) {
  const part = readPart(input);
  const start = readPart(started ?? EMPTY_PART);
  countChange(owner);
  return changePart(owner.profileId, owner.userId, owner.userId, async (_tx, profile) => {
    const before = partOf(profile, owner.userId);
    if (!same(before, start)) {
      throw new Refusal(409, "Your page changed after you opened it, perhaps in another tab. Copy your text, reload the page and add it again.");
    }
    return { part, result: part, change: { action: "update", target: "artist:part", before, after: part } };
  });
}

const paintingOrder = [{ position: "asc" }, { createdAt: "asc" }] satisfies Prisma.ProfileImageOrderByWithRelationInput[];
const listPaintings = (tx: Tx, profileId: string, ownerId: string) =>
  tx.profileImage.findMany({ where: { profileId, artistUserId: ownerId, removedAt: null }, orderBy: paintingOrder });

async function findPainting(tx: Tx, profileId: string, ownerId: string, id: string) {
  const image = await tx.profileImage.findFirst({ where: { id, profileId, artistUserId: ownerId } });
  if (!image) throw new Refusal(404, "Painting not found");
  return image;
}
async function checkRoom(tx: Tx, profileId: string, ownerId: string) {
  if ((await listPaintings(tx, profileId, ownerId)).length >= MAX_ARTIST_PAINTINGS) {
    throw new Refusal(409, `You can show ${MAX_ARTIST_PAINTINGS} paintings. Remove one first.`);
  }
}

const PAINTING_FIELDS = ["title", "year", "note"] as const;
const detailsOf = (image: { title: string; year: number | null; note: string | null }) => ({ title: image.title, year: image.year, note: image.note });

function readPainting(owner: Owner, input: Record<string, unknown>) {
  const unknown = Object.keys(input).find((name) => !(PAINTING_FIELDS as readonly string[]).includes(name));
  if (unknown) throw new Refusal(400, `Unknown field: ${unknown}`);
  const note = typeof input.note === "string" ? input.note.replace(/\[source:[^\]]*\]/g, "") : input.note;
  if (typeof note === "string" && note.length > 300) throw new Refusal(400, "Keep the size and medium under 300 characters");
  const today = formatDate(new Date().toISOString().slice(0, 10));
  const parsed = parseImageDetails({
    ...input, note, role: "PAINTING", right: "ARTIST_PROVIDED", credit: `© ${owner.name}`, rightNote: `Added by the artist on ${today}`,
  });
  if (!parsed.ok) throw new Refusal(400, parsed.error);
  return parsed.value;
}

export async function addPainting(owner: Owner, form: FormData | null) {
  const file = readImageFile(form);
  if (form!.get("permission") !== "yes") throw new Refusal(400, "Confirm that wcWIKI may show this painting");
  const year = String(form!.get("year") ?? "").trim();
  const details = readPainting(owner, { title: form!.get("title"), note: form!.get("note"), year: year ? Number(year) : null });
  countChange(owner);
  await checkRoom(db, owner.profileId, owner.userId); // before the slow work on the image, and again below

  const saved = await storeImageFile(file, "ARTIST_PROVIDED");
  try {
    const result = await changePart(owner.profileId, owner.userId, owner.userId, async (tx) => {
      await checkRoom(tx, owner.profileId, owner.userId);
      const last = (await listPaintings(tx, owner.profileId, owner.userId)).at(-1);
      const image = await tx.profileImage.create({
        data: { ...details, ...saved, profileId: owner.profileId, artistUserId: owner.userId, position: (last?.position ?? -1) + 1 },
      });
      return { result: image, change: { action: "add", target: `artist:painting:${image.id}`, after: detailsOf(image) } };
    });
    await cleanUp(owner.profileId);
    return result;
  } catch (error) {
    await deleteProfileImage(saved.url);
    throw error;
  }
}

/** The change is saved already, so a problem here must not undo or hide it. */
const cleanUp = (profileId: string) =>
  deleteOldPaintings(profileId).catch((error) => console.error("[my-page] old paintings were not deleted", error));

/** One change at a time: the details, { cover } or { move }. */
export async function changePainting(owner: Owner, id: string, body: Record<string, unknown>) {
  countChange(owner);
  return changePart<unknown>(owner.profileId, owner.userId, owner.userId, async (tx) => {
    const image = await findPainting(tx, owner.profileId, owner.userId, id);
    if (image.removedAt) throw new Refusal(404, "Painting not found");
    if ("cover" in body || "move" in body) {
      if (Object.keys(body).length > 1) throw new Refusal(400, "Make one change at a time");
      if ("cover" in body) {
        if (typeof body.cover !== "boolean") throw new Refusal(400, "Invalid request");
        return setCover(tx, owner.profileId, owner.userId, body.cover ? id : null);
      }
      if (body.move !== "earlier" && body.move !== "later") throw new Refusal(400, "Move the painting earlier or later");
      const ids = (await listPaintings(tx, owner.profileId, owner.userId)).map((item) => item.id);
      const from = ids.indexOf(id);
      const to = Math.min(ids.length - 1, Math.max(0, from + (body.move === "earlier" ? -1 : 1)));
      const after = ids.filter((item) => item !== id);
      after.splice(to, 0, id);
      return setOrder(tx, ids, after);
    }
    const { title, year, note } = readPainting(owner, { ...detailsOf(image), ...body });
    const result = await tx.profileImage.update({ where: { id }, data: { title, year, note } });
    return { result, change: { action: "update", target: `artist:painting:${id}`, before: detailsOf(image), after: detailsOf(result) } };
  });
}

async function setCover(tx: Tx, profileId: string, ownerId: string, id: string | null) {
  const covers = { profileId, artistUserId: ownerId, cover: true };
  const before = (await tx.profileImage.findFirst({ where: { ...covers, removedAt: null } }))?.id ?? null;
  if (id) {
    const image = await findPainting(tx, profileId, ownerId, id);
    if (image.removedAt) throw new Refusal(409, "This painting is not on the page now");
    if (!canBeCover(image)) throw new Refusal(400, `The page header must be a painting at least ${COVER_MIN_WIDTH} px wide`);
  }
  await tx.profileImage.updateMany({ where: covers, data: { cover: false } });
  if (id) await tx.profileImage.update({ where: { id }, data: { cover: true } });
  return { result: { id }, change: { action: "update", target: "artist:cover", before: { id: before }, after: { id } } };
}

async function setOrder(tx: Tx, before: string[], after: string[]) {
  for (const [position, id] of after.entries()) await tx.profileImage.update({ where: { id }, data: { position } });
  return { result: { ids: after }, change: { action: "update", target: "artist:order", before: { ids: before }, after: { ids: after } } };
}

async function hidePainting(tx: Tx, profileId: string, ownerId: string, id: string) {
  const image = await findPainting(tx, profileId, ownerId, id);
  if (image.removedAt) throw new Refusal(404, "Painting not found");
  await tx.profileImage.update({ where: { id }, data: { removedAt: new Date() } });
  return { result: { id }, change: { action: "remove", target: `artist:painting:${id}`, before: detailsOf(image) } };
}

export async function removePainting(owner: Owner, id: string) {
  countChange(owner);
  const result = await changePart(owner.profileId, owner.userId, owner.userId, (tx) => hidePainting(tx, owner.profileId, owner.userId, id));
  await cleanUp(owner.profileId);
  return result;
}

/** Delete paintings that were removed long ago, or whose owner lost the page long ago. For one page, also all but the latest removed ones. */
export async function deleteOldPaintings(profileId?: string) {
  const limit = new Date(Date.now() - KEEP_REMOVED_DAYS * 24 * 60 * 60 * 1000);
  const old = await db.profileImage.findMany({ where: { removedAt: { lt: limit } } });
  const extra = profileId
    ? await db.profileImage.findMany({ where: { profileId, removedAt: { gte: limit } }, orderBy: { removedAt: "desc" }, skip: KEEP_REMOVED_COUNT })
    : [];
  const shown = await db.profileImage.findMany({
    where: { artistUserId: { not: null }, removedAt: null, profile: { changes: { none: { action: "end verification", createdAt: { gte: limit } } } } },
    include: { profile: { select: { artist: { select: { connectedUserId: true } } } } },
  });
  const left = shown.filter((image) => image.profile.artist?.connectedUserId !== image.artistUserId);
  for (const image of [...old, ...extra, ...left]) {
    // It may have been restored, or its owner approved again, a moment ago.
    const { count } = await db.profileImage.deleteMany({
      where: { id: image.id, removedAt: image.removedAt, ...(!image.removedAt && { NOT: { profile: { artist: { connectedUserId: image.artistUserId } } } }) },
    });
    if (count) await deleteProfileImage(image.url);
  }
}

/** Staff remove an artist's painting for good. False when the image is not an artist's. */
export async function staffRemovePainting(profileId: string, id: string, staffId: string) {
  const image = await db.profileImage.findFirst({ where: { id, profileId, artistUserId: { not: null } } });
  if (!image) return false;
  await db.$transaction(async (tx) => {
    await tx.$queryRaw`SELECT "id" FROM "ArtistProfile" WHERE "id" = ${profileId} FOR UPDATE`;
    await tx.profileImage.deleteMany({ where: { id } });
    await recordChange(tx, { profileId, userId: staffId, artistUserId: image.artistUserId!, action: "remove for good", target: `artist:painting:${id}`, before: detailsOf(image) });
  });
  await deleteProfileImage(image.url);
  return true;
}

/** Changes to what this account added. A former owner's changes belong to someone else. */
export async function listChanges(profileId: string, ownerId: string, tx: Tx = db) {
  return tx.profileChange.findMany({
    where: { profileId, artistUserId: ownerId },
    orderBy: { createdAt: "desc" }, take: 50,
    select: { id: true, action: true, target: true, before: true, after: true, createdAt: true, userId: true },
  });
}

/** Put back what one change replaced. This is a new change, so it can be undone too. */
export async function undoChange(profileId: string, userId: string, changeId: unknown, ownerId: string | null = null) {
  const result = await changePart(profileId, userId, ownerId, async (tx, profile, keeper) => {
    const change = (await listChanges(profileId, keeper, tx)).find((item) => item.id === changeId);
    if (!change) throw new Refusal(404, "This change can no longer be undone");
    const undone = <T extends { change: Change }>(work: T) => ({ ...work, change: { ...work.change, action: "undo" } });
    const [, kind, id] = change.target.split(":");
    const before = change.before as Record<string, unknown> | null;

    if (kind === "part") {
      const part = readPart(before);
      return undone({ part, result: null, change: { action: "", target: "artist:part", before: partOf(profile, keeper), after: part } });
    }
    if (kind === "cover") return undone({ ...(await setCover(tx, profileId, keeper, (before?.id as string | null) ?? null)), result: null });
    if (kind === "order") {
      const now = (await listPaintings(tx, profileId, keeper)).map((item) => item.id);
      const earlier = (before?.ids as string[]).filter((item) => now.includes(item));
      return undone({ ...(await setOrder(tx, now, [...earlier, ...now.filter((item) => !earlier.includes(item))])), result: null });
    }

    const image = await tx.profileImage.findFirst({ where: { id, profileId, artistUserId: keeper } });
    if (!image) throw new Refusal(409, "This painting is no longer stored");
    if (!before) return undone({ ...(await hidePainting(tx, profileId, keeper, id)), result: null });
    if (image.removedAt) {
      if (change.after) throw new Refusal(409, "This painting is not on the page now. Undo its removal first.");
      await checkRoom(tx, profileId, keeper);
    }
    const restored = await tx.profileImage.update({ where: { id }, data: { ...(before as ReturnType<typeof detailsOf>), removedAt: null } });
    // Without "before", undoing this restore removes the painting again.
    const work: Change = { action: "", target: change.target, after: detailsOf(restored), ...(!image.removedAt && { before: detailsOf(image) }) };
    return undone({ result: null, change: work });
  });
  return { result };
}

type ChangeRow = Awaited<ReturnType<typeof listChanges>>[number];
const withWho = ({ userId, ...change }: ChangeRow, ownerId: string) => ({ ...change, byStaff: userId !== ownerId });

/** Everything the artist's own editor shows. */
export async function loadMyPage({ userId, profileId, name, slug }: Owner) {
  const profile = await db.artistProfile.findUniqueOrThrow({ where: { id: profileId } });
  const copy = profile.published as unknown as PublishedProfile;
  const [paintings, requests, changes] = await Promise.all([
    listPaintings(db, profileId, userId),
    db.artistRequest.findMany({
      where: { profileId, userId }, orderBy: { createdAt: "desc" }, take: 100,
      select: { id: true, kind: true, factId: true, factKind: true, value: true, message: true, status: true, answer: true, createdAt: true },
    }),
    listChanges(profileId, userId),
  ]);
  return {
    name, slug, part: partOf(profile, userId),
    paintings: paintings.map(({ id, url, title, year, note, width, cover }) => ({ id, url, title, year, note, width, cover })),
    facts: copy.facts.filter((fact) => fact.kind !== "LINK"),
    requests,
    changes: changes.map((change) => withWho(change, userId)),
  };
}

/** Who keeps a page and what they changed, for staff. Null when nobody does. */
export async function loadOwner(profileId: string) {
  const artist = await db.artist.findFirst({
    where: { profile: { id: profileId }, connectedUserId: { not: null } },
    select: {
      connectedUser: { select: { id: true, name: true, email: true } },
      artistClaims: { where: { status: "APPROVED" }, select: { id: true, userId: true, proof: true, proofUrl: true, reviewedAt: true } },
    },
  });
  if (!artist?.connectedUser) return null;
  const { id: ownerId, name, email } = artist.connectedUser;
  const claim = artist.artistClaims.find((item) => item.userId === ownerId);
  const [paintings, changes] = await Promise.all([listPaintings(db, profileId, ownerId), listChanges(profileId, ownerId)]);
  return {
    name, email, claimId: claim?.id ?? null, proof: claim?.proof ?? null, proofUrl: claim?.proofUrl ?? null, since: claim?.reviewedAt ?? null,
    paintings: paintings.map((image) => ({ id: image.id, title: image.title, url: smallImageUrl(image) ?? image.url })), changes: changes.map((change) => withWho(change, ownerId)),
  };
}
