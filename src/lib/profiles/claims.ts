import { createHmac } from "crypto";
import { ClaimProof, Prisma } from "@prisma/client";
import { rateLimit } from "@/lib/community";
import { db } from "@/lib/db";
import { isHttpUrl } from "@/lib/editable-fields";
import { syncArtist } from "@/lib/search/sync";
import { allowOnly, type Input, requiredText, text, webAddress } from "./inputs";
import { refreshLinks } from "./owner";
import { updateSearch } from "./publish";
import type { PublishedProfile } from "./published";
import { recordChange, Refusal } from "./staff";
import { ofKind } from "./wording";

type Tx = Prisma.TransactionClient;

const DAY = 24 * 60 * 60 * 1000;
const CLAIMS_PER_DAY = 5;
/** No I, L, O, 0 or 1, which people mix up when they copy a code. */
const LETTERS = "ABCDEFGHJKMNPQRSTUVWXYZ23456789";

/** A code that only this person can have for this page, so a code seen on someone's site is no use to others. */
export function claimCode(userId: string, artistId: string) {
  const secret = process.env.AUTH_SECRET ?? process.env.NEXTAUTH_SECRET;
  if (!secret) throw new Error("AUTH_SECRET or NEXTAUTH_SECRET must be set");
  const bytes = createHmac("sha256", secret).update(JSON.stringify(["artist-claim", userId, artistId])).digest();
  return `wcwiki-${[...bytes.subarray(0, 10)].map((byte) => LETTERS[byte % LETTERS.length]).join("")}`;
}

export type ClaimOption = { proof: ClaimProof; sendTo: { label: string; href: string }[] };

/** The kinds of proof that wcWIKI can receive now. */
export async function claimOptions(): Promise<ClaimOption[]> {
  const settings = await db.siteSettings.findUnique({
    where: { id: "default" }, select: { socialInstagram: true, socialFacebook: true, contactEmail: true },
  });
  const accounts = [["Instagram", settings?.socialInstagram], ["Facebook", settings?.socialFacebook]]
    .flatMap(([name, href]) => (isHttpUrl(href) ? [{ label: `wcWIKI on ${name}`, href: String(href) }] : []));
  const email = settings?.contactEmail;
  return [
    { proof: "WEBSITE_CODE", sendTo: [] },
    ...(accounts.length ? [{ proof: ClaimProof.ACCOUNT_MESSAGE, sendTo: accounts }] : []),
    ...(email ? [{ proof: ClaimProof.WEBSITE_EMAIL, sendTo: [{ label: email, href: `mailto:${email}` }] }] : []),
    { proof: "REPRESENTATIVE", sendTo: [] },
  ];
}

export const claimArtist = {
  id: true, name: true, slug: true, deathYear: true, connectedUserId: true, profile: { select: { id: true, published: true } },
} satisfies Prisma.ArtistSelect;
type ClaimArtist = Prisma.ArtistGetPayload<{ select: typeof claimArtist }>;

/** The published page decides. An older page without one is historical when it has a year of death. */
export const isLivingArtist = ({ deathYear, profile }: Pick<ClaimArtist, "deathYear" | "profile">) =>
  profile?.published ? (profile.published as unknown as PublishedProfile).kind === "LIVING" : !deathYear;

function parseClaim(input: Input) {
  allowOnly(input, ["artistId", "proof", "proofUrl", "correction", "message", "confirmed"]);
  const proof = Object.values(ClaimProof).find((item) => item === input.proof);
  if (!proof) throw new Refusal(400, "Choose how you want to prove it is you");
  const proofUrl = webAddress(input, "proofUrl", "Your website or profile");
  if (!proofUrl) throw new Refusal(400, "Give the address of your website or profile");
  const message = text(input, "message", "Your message", 2000);
  if (proof === "REPRESENTATIVE" && (message ?? "").length < 20) {
    throw new Refusal(400, "Say who you are and how you represent the artist, in at least 20 characters");
  }
  if (input.confirmed !== true) throw new Refusal(400, "Confirm that you may manage this page");
  return {
    artistId: requiredText(input, "artistId", "Artist"),
    data: { proof, proofUrl, message, correction: text(input, "correction", "Your correction", 2000) },
  };
}

export async function sendClaim(input: Input, userId: string) {
  const { artistId, data } = parseClaim(input);
  if (!(await claimOptions()).some((option) => option.proof === data.proof)) {
    throw new Refusal(400, "wcWIKI cannot receive this kind of proof yet. Choose another.");
  }
  const artist = await db.artist.findUnique({ where: { id: artistId }, select: claimArtist });
  if (!artist) throw new Refusal(404, "Artist not found");
  if (!isLivingArtist(artist)) throw new Refusal(400, "Pages about historical artists cannot be claimed");
  if (artist.connectedUserId) throw new Refusal(409, "This page already has an owner");
  const other = await db.artist.findUnique({ where: { connectedUserId: userId }, select: { name: true } });
  if (other) throw new Refusal(409, `Your account already keeps the page of ${other.name}. One account can keep one page.`);

  const key = { artistId_userId: { artistId, userId } };
  const earlier = await db.artistClaim.findUnique({ where: key });
  if (earlier?.status === "PENDING") throw new Refusal(409, "You already sent a claim for this page. Staff will answer it.");
  if (!rateLimit(`artist-claim:${userId}`, CLAIMS_PER_DAY, DAY)) {
    throw new Refusal(429, "You have sent several claims today. Try again tomorrow.");
  }
  const fresh = {
    ...data, code: claimCode(userId, artistId), status: "PENDING" as const,
    reviewedById: null, reviewNote: null, reviewedAt: null, createdAt: new Date(),
  };
  const { id, status } = await db.artistClaim.upsert({ where: key, create: { ...fresh, artistId, userId }, update: fresh });
  return { id, status };
}

/** Sites where the first part of the address says nothing about who owns a page. */
const SHARED_SITES = [
  "instagram.com", "facebook.com", "youtube.com", "x.com", "twitter.com", "pinterest.com", "behance.net", "tiktok.com", "linkedin.com", "linktr.ee",
  "sites.google.com", "medium.com", "patreon.com", "etsy.com", "saatchiart.com", "deviantart.com", "flickr.com", "vimeo.com",
];

/** The same page, or a page on the artist's own website. In doubt staff see a warning, never the other way round. */
function samePlace(known: string, claimed: string) {
  const [a, b] = [known, claimed].map((address) => {
    const { hostname, pathname, searchParams } = new URL(address);
    return { host: hostname.replace(/^(www|m)\./, "").toLowerCase(), path: pathname.replace(/\/+$/, ""), id: searchParams.get("id") };
  });
  if (a.host !== b.host) return false;
  if (SHARED_SITES.includes(a.host)) return a.path !== "" && a.path === b.path && a.id === b.id;
  return a.path === b.path || !a.path || !b.path;
}

function knownLinks(artist: { website: string | null; socialLinks: Prisma.JsonValue; profile: { published: Prisma.JsonValue } | null }) {
  const copy = artist.profile?.published as unknown as PublishedProfile | null;
  const facts = copy ? ofKind(copy, "LINK").map((fact) => fact.value.url) : [];
  return [...new Set([artist.website, ...Object.values((artist.socialLinks ?? {}) as Record<string, unknown>), ...facts])]
    .filter((link): link is string => typeof link === "string" && isHttpUrl(link));
}

/** Open claims for staff, oldest first, or the last ones answered. */
export async function listClaims(answered: boolean) {
  const claims = await db.artistClaim.findMany({
    where: { status: answered ? { not: "PENDING" } : "PENDING" },
    orderBy: answered ? { updatedAt: "desc" } : { createdAt: "asc" },
    take: answered ? 100 : 200,
    select: {
      id: true, status: true, proof: true, proofUrl: true, code: true, message: true, correction: true, reviewNote: true, reviewedAt: true, createdAt: true,
      user: { select: { id: true, name: true, email: true, createdAt: true, suspendedAt: true } },
      artist: { select: {
        id: true, name: true, slug: true, website: true, socialLinks: true, connectedUserId: true, profile: { select: { id: true, published: true } },
        artistClaims: { where: { status: "PENDING" }, select: { id: true } },
      } },
    },
  });
  return claims.map(({ artist, user: { suspendedAt, ...user }, ...claim }) => {
    const known = knownLinks(artist);
    return {
      ...claim, user: { ...user, suspended: suspendedAt !== null }, known,
      matches: !!claim.proofUrl && known.some((link) => samePlace(link, claim.proofUrl!)),
      others: artist.artistClaims.filter((other) => other.id !== claim.id).length,
      artist: {
        name: artist.name, slug: artist.slug, profileId: artist.profile?.id ?? null, live: !!artist.profile?.published, owned: artist.connectedUserId !== null,
      },
    };
  });
}

const notify = (tx: Tx, userId: string, message: string, link: string) =>
  tx.notification.create({ data: { userId, type: "ARTIST_CLAIM", message, link } });

/** Hold the profile, then the artist, in the order that publishing takes them. */
async function holdPage(tx: Tx, artistId: string) {
  await tx.$queryRaw`SELECT "id" FROM "ArtistProfile" WHERE "artistId" = ${artistId} FOR UPDATE`;
  await tx.$queryRaw`SELECT "id" FROM "Artist" WHERE "id" = ${artistId} FOR UPDATE`;
}

/** An account that is being deleted cannot receive a page. Taken before the page, and it does not block other work of this person. */
const holdPerson = (tx: Tx, userId: string) => tx.$queryRaw`SELECT "id" FROM "User" WHERE "id" = ${userId} FOR NO KEY UPDATE`;

/** Two answers about one page wait for each other. */
async function findClaim(tx: Tx, id: string) {
  const [found] = await tx.$queryRaw<{ artistId: string; userId: string }[]>`SELECT "artistId", "userId" FROM "ArtistClaim" WHERE "id" = ${id}`;
  if (!found) throw new Refusal(404, "Claim not found");
  await holdPerson(tx, found.userId);
  await holdPage(tx, found.artistId);
  const claim = await tx.artistClaim.findUnique({ where: { id }, include: { artist: { select: claimArtist }, user: { select: { suspendedAt: true } } } });
  if (!claim) throw new Refusal(404, "Claim not found");
  return claim;
}

export async function approveClaim(id: string, staffId: string) {
  const { artistId } = await db.$transaction(async (tx) => {
    const { artist, artistId, userId, user, status, proof } = await findClaim(tx, id);
    if (status !== "PENDING") throw new Refusal(409, "This claim is already answered");
    if (userId === staffId) throw new Refusal(403, "Another member of staff must check your own claim");
    if (artist.connectedUserId) throw new Refusal(409, "This page already has an owner. End that verification first.");
    if (user.suspendedAt) throw new Refusal(409, "This account is suspended");
    if (!artist.profile?.published) throw new Refusal(409, "Publish this artist's profile first, then approve the claim");
    if (!isLivingArtist(artist)) throw new Refusal(409, "Pages about historical artists cannot be claimed");
    if (await tx.artist.findUnique({ where: { connectedUserId: userId } })) throw new Refusal(409, "This account already keeps another page");

    // The account can be connected once only, so a second approval at the same moment fails here.
    await tx.artist.update({ where: { id: artistId }, data: { connectedUserId: userId } });
    await tx.artistClaim.update({ where: { id }, data: { status: "APPROVED", reviewedById: staffId, reviewedAt: new Date(), reviewNote: null } });
    await tx.user.update({ where: { id: userId }, data: { isArtist: true, artistVerified: true } });
    await recordChange(tx, { profileId: artist.profile.id, userId: staffId, action: "approve claim", target: "owner", after: { userId, proof } });
    await notify(tx, userId, `Your page is verified. You can now edit ${artist.name}.`, "/my-page");
    await refreshLinks(tx, artistId); // someone who kept this page before gets their links back
    return { artistId };
  });
  await updateSearch(() => syncArtist(artistId));
  return { id };
}

export function declineClaim(id: string, staffId: string, note: string) {
  return db.$transaction(async (tx) => {
    const { artist, userId, status } = await findClaim(tx, id);
    if (status !== "PENDING") throw new Refusal(409, "This claim is already answered");
    await tx.artistClaim.update({ where: { id }, data: { status: "REJECTED", reviewedById: staffId, reviewedAt: new Date(), reviewNote: note } });
    await notify(tx, userId, `We could not confirm your claim for ${artist.name}. See why, and try again.`, `/artists/${artist.slug}/claim`);
    return { id };
  });
}

/** What the person added stays saved, but the page shows it only while their account is connected. */
async function disconnect(tx: Tx, artist: { id: string }, userId: string) {
  await tx.artist.update({ where: { id: artist.id }, data: { connectedUserId: null } });
  await refreshLinks(tx, artist.id);
  await tx.artistRequest.updateMany({
    where: { userId, status: "OPEN" }, data: { status: "DECLINED", answer: "This account no longer keeps the page.", answeredAt: new Date() },
  });
  await tx.user.update({ where: { id: userId }, data: { artistVerified: false } });
}

export async function endVerification(id: string, staffId: string, reason: string) {
  const { artistId } = await db.$transaction(async (tx) => {
    const { artist, userId, status } = await findClaim(tx, id);
    if (status !== "APPROVED" || artist.connectedUserId !== userId) throw new Refusal(409, "This person does not keep the page now");
    await disconnect(tx, artist, userId);
    await tx.artistClaim.update({ where: { id }, data: { status: "REJECTED", reviewedById: staffId, reviewedAt: new Date(), reviewNote: reason } });
    if (artist.profile) {
      await recordChange(tx, { profileId: artist.profile.id, userId: staffId, action: "end verification", target: "owner", before: { userId }, after: { reason } });
    }
    await notify(tx, userId, `You no longer keep the page of ${artist.name}. See why.`, `/artists/${artist.slug}/claim`);
    return { artistId: artist.id };
  });
  await updateSearch(() => syncArtist(artistId));
  return { id };
}

/**
 * When an account is deleted, its page is released and everything the person
 * added is removed. Gives back the image files to delete once this is saved.
 */
export async function forgetArtist(tx: Tx, userId: string): Promise<string[]> {
  await holdPerson(tx, userId);
  const artist = await tx.artist.findUnique({ where: { connectedUserId: userId }, select: claimArtist });
  if (artist) {
    await holdPage(tx, artist.id);
    await disconnect(tx, artist, userId);
  }
  const images = await tx.profileImage.findMany({ where: { artistUserId: userId }, select: { url: true } });
  await tx.profileImage.deleteMany({ where: { artistUserId: userId } });
  await tx.artistProfile.updateMany({ where: { artistPartBy: userId }, data: { artistPart: Prisma.DbNull, artistPartBy: null, artistPartAt: null } });
  await tx.profileChange.deleteMany({ where: { artistUserId: userId } });
  await tx.artistRequest.deleteMany({ where: { userId } });
  await tx.artistClaim.deleteMany({ where: { userId } });
  return images.map((image) => image.url);
}

/** The page this person keeps, or else the last claim they sent. For their dashboard. */
export async function myClaim(userId: string) {
  const kept = await db.artist.findUnique({ where: { connectedUserId: userId }, select: { id: true } });
  const claim = await db.artistClaim.findFirst({
    where: { userId, ...(kept && { artistId: kept.id }) }, orderBy: { updatedAt: "desc" }, select: { status: true, artist: { select: { name: true, slug: true, connectedUserId: true } } },
  });
  if (!claim) return null;
  const { connectedUserId, ...artist } = claim.artist;
  return { status: claim.status, keeps: connectedUserId === userId, artist };
}
