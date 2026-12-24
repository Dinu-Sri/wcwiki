import fs from "fs/promises";
import os from "os";
import path from "path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { DELETE as endVerification, PATCH as answerClaim } from "@/app/api/artist-claims/[id]/route";
import { GET as listClaims, POST as send } from "@/app/api/artist-claims/route";
import { POST as proposeEdit } from "@/app/api/edits/route";
import { GET as entity } from "@/app/api/entity/route";
import { DELETE as deleteProfile, GET as readProfile, PATCH as changeProfileRoute } from "@/app/api/admin/profiles/[id]/route";

import { DELETE as deleteAccount } from "@/app/api/v1/app/me/route";
import { DELETE as staffRemoveImage, PATCH as staffChangeImage } from "@/app/api/admin/profiles/[id]/images/[imageId]/route";
import { DELETE as takeDown, POST as publish } from "@/app/api/admin/profiles/[id]/publish/route";
import { GET as readOwner } from "@/app/api/admin/profiles/[id]/owner/route";
import { POST as staffUndo } from "@/app/api/admin/profiles/[id]/undo/route";
import { GET as myPage, PATCH as saveMyPage } from "@/app/api/my-page/route";
import { POST as addPainting } from "@/app/api/my-page/paintings/route";
import { DELETE as removePainting, PATCH as changePainting } from "@/app/api/my-page/paintings/[id]/route";
import { POST as dailyJob } from "@/app/api/admin/search-analytics/auto-aggregate/route";
import { GET as listRequests } from "@/app/api/admin/artist-requests/route";
import { PATCH as answerRequest } from "@/app/api/admin/artist-requests/[id]/route";
import { POST as sendRequest } from "@/app/api/my-page/requests/route";
import { POST as undo } from "@/app/api/my-page/undo/route";
import { db } from "@/lib/db";
import { type ArtistPart, EMPTY_PART } from "@/lib/profiles/artist-part";
import { deleteOldPaintings } from "@/lib/profiles/owner";
import { loadPublished } from "@/lib/profiles/load";
import { claimCode, claimOptions, forgetArtist } from "@/lib/profiles/claims";
import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import { createUser, params, request, signInAs, signOut, switchTo } from "./helpers";

const SITE = "https://painter.example.org";
let count = 0;

/** An artist with a published page, unless told otherwise. */
export async function painter({ kind = "LIVING" as "LIVING" | "HISTORICAL", published = true, ...artist }: Record<string, unknown> & { kind?: "LIVING" | "HISTORICAL"; published?: boolean } = {}) {
  const slug = `painter-${++count}`;
  const row = await db.artist.create({ data: { name: "Test Painter", slug, ...artist } });
  if (!published) return { artistId: row.id, slug, profileId: "" };
  const copy = { version: 1, name: row.name, kind, summary: "Paints harbours.", biography: [], questions: [], facts: [], sources: [], images: [] };
  const profile = await db.artistProfile.create({
    data: {
      name: row.name, slug, kind, artistId: row.id, state: "PUBLISHED", summary: "Paints harbours.",
      published: copy, publishedAt: new Date("2026-03-04T00:00:00Z"), firstPublishedAt: new Date("2026-03-04T00:00:00Z"),
    },
  });
  return { artistId: row.id, slug, profileId: profile.id };
}
const claimBody = (artistId: string, more: object = {}) => ({ artistId, proof: "WEBSITE_CODE", proofUrl: SITE, confirmed: true, ...more });
const claim = (artistId: string, more?: object) => send(request("POST", claimBody(artistId, more)));

describe("sending a claim", () => {
  let artistId: string;
  let me: { id: string; role: string };
  beforeEach(async () => {
    ({ artistId } = await painter());
    me = await signInAs("USER");
  });

  it("gives one code for each person and page", () => {
    const code = claimCode("a", "b");
    expect(code).toMatch(/^wcwiki-[A-HJKMNP-Z2-9]{10}$/);
    expect(claimCode("a", "b")).toBe(code);
    expect(new Set([code, claimCode("a", "c"), claimCode("c", "b"), claimCode("ab", "")]).size).toBe(4);
  });

  it("saves the proof with the code that was shown", async () => {
    const answer = await claim(artistId, { correction: "I moved to Perth." });
    expect(answer.status).toBe(201);
    expect(await db.artistClaim.findFirstOrThrow()).toMatchObject({
      userId: me.id, status: "PENDING", proof: "WEBSITE_CODE", proofUrl: SITE, code: claimCode(me.id, artistId), correction: "I moved to Perth.",
    });
    expect(JSON.stringify(await answer.json())).not.toContain("example.org");
  });

  it.each([
    ["no proof", { proof: undefined }], ["an unknown proof", { proof: "MAGIC" }], ["no address", { proofUrl: "" }],
    ["no confirmation", { confirmed: false }], ["a script address", { proofUrl: "javascript:alert(1)" }],
    ["a representative who says nothing", { proof: "REPRESENTATIVE" }], ["a long correction", { correction: "x".repeat(2001) }],
    ["proof wcWIKI cannot receive", { proof: "WEBSITE_EMAIL" }],
  ])("refuses %s", async (_name, more) => {
    expect((await claim(artistId, more)).status).toBe(400);
    expect(await db.artistClaim.count()).toBe(0);
  });

  it("accepts a representative who says who they are", async () => {
    expect((await claim(artistId, { proof: "REPRESENTATIVE", message: "I run the gallery that shows the artist." })).status).toBe(201);
  });

  it("needs a sign-in and an active account", async () => {
    await db.user.update({ where: { id: me.id }, data: { suspendedAt: new Date() } });
    expect((await claim(artistId)).status).toBe(403);
    signOut();
    expect((await claim(artistId)).status).toBe(401);
  });

  it("refuses historical artists", async () => {
    const old = await painter({ published: false, deathYear: 1851 });
    const historical = await painter({ kind: "HISTORICAL" });
    for (const { artistId: id } of [old, historical]) expect((await claim(id)).status).toBe(400);
    expect((await claim("missing")).status).toBe(404);
  });

  it("refuses a page that has an owner, and a person who keeps another page", async () => {
    const other = await createUser();
    const owned = await painter({ connectedUserId: other.id });
    expect((await claim(owned.artistId)).status).toBe(409);
    switchTo(other);
    expect((await claim(artistId)).status).toBe(409);
  });

  it("allows one open claim, and another try after an answer", async () => {
    expect((await claim(artistId)).status).toBe(201);
    expect((await claim(artistId)).status).toBe(409);
    await db.artistClaim.updateMany({ data: { status: "REJECTED", reviewNote: "Code not found", reviewedAt: new Date() } });
    expect((await claim(artistId, { proofUrl: `${SITE}/about` })).status).toBe(201);
    expect(await db.artistClaim.findMany()).toEqual([
      expect.objectContaining({ status: "PENDING", proofUrl: `${SITE}/about`, reviewNote: null, reviewedAt: null }),
    ]);
  });

  it("refuses the sixth claim in a day", async () => {
    const answers = [];
    for (let i = 0; i < 6; i++) answers.push((await claim((await painter()).artistId)).status);
    expect(answers).toEqual([201, 201, 201, 201, 201, 429]);
  });

  it("offers message and email proof only when wcWIKI can receive them", async () => {
    const offered = async () => (await claimOptions()).map((option) => option.proof);
    expect(await offered()).toEqual(["WEBSITE_CODE", "REPRESENTATIVE"]);
    await db.siteSettings.create({ data: { id: "default", socialInstagram: "https://instagram.com/wcwiki", contactEmail: "hello@example.org" } });
    expect(await offered()).toEqual(["WEBSITE_CODE", "ACCOUNT_MESSAGE", "WEBSITE_EMAIL", "REPRESENTATIVE"]);
    expect((await claim(artistId, { proof: "WEBSITE_EMAIL" })).status).toBe(201);
  });
});

it("the public artist data does not say which account keeps the page", async () => {
  const owner = await createUser();
  const { slug } = await painter({ connectedUserId: owner.id });
  const answer = await entity(new NextRequest(`http://test.local/?type=artist&slug=${slug}`));
  const data = await answer.json();
  expect(data).toMatchObject({ verified: true });
  expect(JSON.stringify(data)).not.toContain(owner.id);
});

const decide = (id: string, body: object) => answerClaim(request("PATCH", body), params({ id }));
const approve = (id: string) => decide(id, { action: "approve" });
const end = (id: string, reason = "This was not the artist") => endVerification(request("DELETE", { reason }), params({ id }));
const openClaim = (artistId: string, userId: string, more: object = {}) =>
  db.artistClaim.create({ data: { artistId, userId, proof: "WEBSITE_CODE", proofUrl: SITE, code: claimCode(userId, artistId), ...more } });

/** A published page with its verified artist, who is signed in. */
export async function verified(proof: "WEBSITE_CODE" | "REPRESENTATIVE" = "WEBSITE_CODE") {
  const page = await painter();
  const owner = await createUser();
  const { id: claimId } = await openClaim(page.artistId, owner.id, { proof });
  const staff = await signInAs("APPROVER");
  expect((await approve(claimId)).status).toBe(200);
  switchTo(owner);
  return { ...page, owner, staff, claimId };
}

describe("answering claims", () => {
  let page: Awaited<ReturnType<typeof painter>>;
  let person: Awaited<ReturnType<typeof createUser>>;
  let claimId: string;
  beforeEach(async () => {
    page = await painter({ website: "https://www.painter.example.org/home" });
    person = await createUser();
    claimId = (await openClaim(page.artistId, person.id)).id;
    await signInAs("APPROVER");
  });
  const owner = async () => (await db.artist.findUnique({ where: { id: page.artistId } }))?.connectedUserId;

  it.each(["USER", "EDITOR"] as const)("%s cannot read, answer or end claims", async (role) => {
    await signInAs(role);
    expect((await listClaims(request("GET"))).status).toBe(403);
    expect((await approve(claimId)).status).toBe(403);
    expect((await end(claimId)).status).toBe(403);
    expect(await owner()).toBeNull();
  });

  it("shows staff what they need to compare", async () => {
    const rival = await createUser();
    await openClaim(page.artistId, rival.id, { proofUrl: "https://painter-example.org" });
    const { data } = await (await listClaims(request("GET"))).json();
    expect(data).toEqual([
      expect.objectContaining({ id: claimId, code: claimCode(person.id, page.artistId), known: ["https://www.painter.example.org/home"], matches: true, others: 1 }),
      expect.objectContaining({ matches: false, others: 1 }),
    ]);
    expect(data[0].user).toMatchObject({ name: person.name, email: person.email });
  });

  it("compares the whole address on sites that many people share", async () => {
    const compare = async (known: string, claimed: string) => {
      await db.artist.update({ where: { id: page.artistId }, data: { website: known } });
      await db.artistClaim.update({ where: { id: claimId }, data: { proofUrl: claimed } });
      return (await (await listClaims(request("GET"))).json()).data[0].matches;
    };
    expect(await compare("https://www.youtube.com/channel/UCreal", "https://youtube.com/channel/UCreal/")).toBe(true);
    expect(await compare("https://painter.example.org", "https://painter.example.org/contact")).toBe(true);
    for (const [known, claimed] of [
      ["https://youtube.com/channel/UCreal", "https://youtube.com/channel/UCfake"], ["https://facebook.com/profile.php?id=1", "https://facebook.com/profile.php?id=2"],
      ["https://sites.google.com/view/real", "https://sites.google.com/view/fake"], ["https://linktr.ee/real", "https://linktr.ee/fake"],
      ["https://instagram.com/", "https://instagram.com/fake"],
    ]) expect(await compare(known, claimed), claimed).toBe(false);
  });

  it("connects the account and tells the artist", async () => {
    expect((await approve(claimId)).status).toBe(200);
    expect(await owner()).toBe(person.id);
    expect(await db.user.findUnique({ where: { id: person.id } })).toMatchObject({ isArtist: true, artistVerified: true });
    expect(await db.artistClaim.findFirst()).toMatchObject({ status: "APPROVED", reviewedAt: expect.any(Date), reviewedById: expect.any(String) });
    expect(await db.notification.findMany()).toEqual([expect.objectContaining({ userId: person.id, type: "ARTIST_CLAIM", link: "/my-page" })]);
    expect(await db.profileChange.findFirst()).toMatchObject({ action: "approve claim", target: "owner" });
    expect((await approve(claimId)).status).toBe(409);
  });

  it("waits for a published page about a living artist", async () => {
    const older = await painter({ published: false });
    const early = await openClaim(older.artistId, (await createUser()).id);
    const answer = await approve(early.id);
    expect(answer.status).toBe(409);
    expect((await answer.json()).error).toContain("Publish this artist's profile first");
    const historical = await painter({ kind: "HISTORICAL" });
    expect((await approve((await openClaim(historical.artistId, (await createUser()).id)).id)).status).toBe(409);
  });

  it("does not let staff approve their own claim", async () => {
    const staff = await signInAs("SUPER_ADMIN");
    const own = await openClaim(page.artistId, staff.id);
    expect((await approve(own.id)).status).toBe(403);
    expect(await owner()).toBeNull();
  });

  it("refuses a suspended account", async () => {
    await db.user.update({ where: { id: person.id }, data: { suspendedAt: new Date() } });
    expect((await approve(claimId)).status).toBe(409);
  });

  it("gives one owner when two claims are approved at once", async () => {
    const rival = await openClaim(page.artistId, (await createUser()).id);
    const answers = await Promise.all([approve(claimId), approve(rival.id)]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);
    expect(await db.artistClaim.count({ where: { status: "APPROVED" } })).toBe(1);
    expect(await db.artistClaim.count({ where: { status: "PENDING" } })).toBe(1);
  });

  it("gives a person one page when two of their claims are approved at once", async () => {
    const second = await openClaim((await painter()).artistId, person.id);
    const answers = await Promise.all([approve(claimId), approve(second.id)]);
    expect(answers.map((answer) => answer.status).sort()).toEqual([200, 409]);
  });

  it("declines with a reason that the person can read", async () => {
    expect((await decide(claimId, { action: "decline" })).status).toBe(400);
    expect((await decide(claimId, { action: "explode" })).status).toBe(400);
    expect((await decide(claimId, { action: "decline", note: "We could not find the code." })).status).toBe(200);
    expect(await db.artistClaim.findFirst()).toMatchObject({ status: "REJECTED", reviewNote: "We could not find the code." });
    expect(await db.notification.findFirst()).toMatchObject({ userId: person.id, link: `/artists/${page.slug}/claim` });
    expect((await decide(claimId, { action: "decline", note: "We could not find the code." })).status).toBe(409);
    expect(await owner()).toBeNull();
  });

  it("ends a verification and gives the page back", async () => {
    expect((await end(claimId)).status).toBe(409);
    await approve(claimId);
    expect((await end(claimId, " ")).status).toBe(400);
    expect((await end(claimId)).status).toBe(200);
    expect(await owner()).toBeNull();
    expect(await db.user.findUnique({ where: { id: person.id } })).toMatchObject({ artistVerified: false });
    expect(await db.artistClaim.findFirst()).toMatchObject({ status: "REJECTED", reviewNote: "This was not the artist" });
    expect((await end(claimId)).status).toBe(409);
  });

  it("keeps the public and other tools away from a verified artist", async () => {
    await approve(claimId);
    await signInAs("APPROVER");
    const older = await painter({ published: false, connectedUserId: (await createUser()).id });
    for (const entityId of [page.artistId, older.artistId]) {
      const body = { entityType: "ARTIST", entityId, edits: [{ field: "bio", oldValue: null, newValue: "Changed" }] };
      expect((await proposeEdit(request("POST", body))).status).toBe(409);
    }
  });

  it("does not delete a profile while an artist keeps the page", async () => {
    await approve(claimId);
    await db.artistProfile.updateMany({ data: { published: Prisma.DbNull } });
    expect((await deleteProfile(request("DELETE"), params({ id: page.profileId }))).status).toBe(409);
  });

  it("deleting an account releases its page and removes its claims", async () => {
    await approve(claimId);
    await db.$transaction((tx) => forgetArtist(tx, person.id));
    expect(await owner()).toBeNull();
    expect(await db.artistClaim.count()).toBe(0);
  });
});

describe("the artist's part", () => {
  let folder: string;
  beforeAll(async () => {
    folder = await fs.mkdtemp(path.join(os.tmpdir(), "wcwiki-artist-"));
    vi.stubEnv("UPLOAD_DIR", folder);
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await fs.rm(folder, { recursive: true });
  });
  beforeEach(() => fs.rm(path.join(folder, "profiles"), { recursive: true, force: true }));
  const files = () => fs.readdir(path.join(folder, "profiles")).catch(() => []);

  let page: Awaited<ReturnType<typeof verified>>;
  beforeEach(async () => void (page = await verified()));

  const words = (statement: string, more: Partial<ArtistPart> = {}): ArtistPart => ({ ...EMPTY_PART, statement, ...more });
  const save = (part: unknown, before: unknown = EMPTY_PART) => saveMyPage(request("PATCH", { part, before }));
  const live = async () => (await loadPublished(page.slug))!;
  const mine = async () => (await (await myPage()).json()).data;
  const paint = async (title = "Harbour", { width = 1300, permission = "yes", ...more }: Record<string, string | number> & { width?: number; permission?: string } = {}) => {
    const png = await sharp({ create: { width, height: 100, channels: 3, background: "#456" } }).png().toBuffer();
    const body = new FormData();
    body.set("file", new File([new Uint8Array(png)], "a.png", { type: "image/png" }));
    for (const [name, value] of Object.entries({ title, year: "2024", note: "38 x 56 cm", permission, ...more })) body.set(name, String(value));
    return addPainting(new NextRequest("http://test.local/", { method: "POST", body }));
  };
  const idOf = async (answer: Response) => (await answer.json()).data.id as string;
  const titles = async () => (await live()).profile.images.map((image) => image.title);
  const undoLast = async () => undo(request("POST", { changeId: (await mine()).changes[0].id }));

  it("is public at once, and staff work goes on as it was", async () => {
    const before = await db.artistProfile.findUniqueOrThrow({ where: { id: page.profileId } });
    expect((await save(words("I paint water.", { links: [{ platform: "instagram", url: "https://instagram.com/me" }] }))).status).toBe(200);
    expect(await live()).toMatchObject({ statement: "I paint water.", owner: "artist", claimable: false });
    expect((await live()).updatedAt.getTime()).toBeGreaterThan((await live()).publishedAt.getTime());
    expect(await db.artistProfile.findUnique({ where: { id: page.profileId } })).toMatchObject({ state: "PUBLISHED", updatedAt: before.updatedAt });
    expect((await db.artist.findUnique({ where: { id: page.artistId } }))?.socialLinks).toEqual({ instagram: "https://instagram.com/me" });
  });

  it("says when a representative keeps the page", async () => {
    page = await verified("REPRESENTATIVE");
    expect((await live()).owner).toBe("representative");
  });

  it("cannot touch anything else", async () => {
    expect((await save({ ...EMPTY_PART, summary: "The greatest" })).status).toBe(400);
    expect((await saveMyPage(request("PATCH", { part: EMPTY_PART, profileId: "x" }))).status).toBe(400);
    expect((await live()).profile.summary).toBe("Paints harbours.");
  });

  it("is closed to people who do not keep a page, and to suspended owners", async () => {
    await db.user.update({ where: { id: page.owner.id }, data: { suspendedAt: new Date() } });
    expect((await save(words("Mine"))).status).toBe(403);
    await signInAs("USER");
    expect((await save(words("Mine"))).status).toBe(403);
    expect((await paint()).status).toBe(403);
    signOut();
    expect((await myPage()).status).toBe(401);
    expect((await live()).statement).toBe("");
  });

  it("refuses an older tab", async () => {
    await save(words("First"));
    expect((await save(words("From the old tab"))).status).toBe(409);
    expect((await save(words("Second"), words("First"))).status).toBe(200);
    expect((await live()).statement).toBe("Second");
  });

  it("stays when staff publish a new version", async () => {
    await save(words("I paint water.", { links: [{ platform: "website", url: "https://new.example.org" }] }));
    await paint();
    await signInAs("APPROVER");
    const at = () => params({ id: page.profileId });
    const source = await db.profileSource.create({ data: { profileId: page.profileId, level: "PRESS", title: "Paper", url: SITE, readAt: new Date() } });
    const text = { summary: "Paints rivers.", biography: [{ heading: "Life", text: `Grew up here.[source:${source.id}]` }], state: "IN_REVIEW" };
    expect((await changeProfileRoute(request("PATCH", text), at())).status).toBe(200);
    const { data } = await (await readProfile(request("GET"), at())).json();
    expect(data.images).toEqual([]);
    expect((await publish(request("POST", { seen: data.updatedAt }), at())).status).toBe(200);
    expect(await live()).toMatchObject({ statement: "I paint water.", profile: { summary: "Paints rivers." } });
    expect(await titles()).toEqual(["Harbour"]);
    expect(JSON.stringify((await db.artistProfile.findUnique({ where: { id: page.profileId } }))?.published)).not.toContain("Harbour");
    expect((await db.artist.findUnique({ where: { id: page.artistId } }))?.website).toBe("https://new.example.org");
  });

  it("disappears when the verification ends, and is not given to a new owner", async () => {
    await save(words("I paint water.", { links: [{ platform: "website", url: "https://new.example.org" }] }));
    await paint();
    switchTo(page.staff);
    await end(page.claimId);
    expect(await live()).toMatchObject({ statement: "", owner: null, claimable: true });
    expect(await titles()).toEqual([]);
    expect((await db.artist.findUnique({ where: { id: page.artistId } }))?.website).toBeNull();
    switchTo(page.owner);
    expect((await save(words("Still me"))).status).toBe(403);

    const next = await createUser();
    const claimed = await openClaim(page.artistId, next.id);
    switchTo(page.staff);
    await approve(claimed.id);
    switchTo(next);
    expect(await mine()).toMatchObject({ part: EMPTY_PART, paintings: [], changes: [] });
    expect((await save(words("New owner"))).status).toBe(200);
    expect(await live()).toMatchObject({ statement: "New owner" });
    expect(await titles()).toEqual([]);
    expect((await undoLast()).status).toBe(200);
    expect((await live()).statement).toBe("");
  });

  it("is removed with the account", async () => {
    await save(words("I paint water."));
    await paint();
    const urls = await db.$transaction((tx) => forgetArtist(tx, page.owner.id));
    expect(urls).toHaveLength(1);
    expect(await db.profileImage.count()).toBe(0);
    expect(await db.artistProfile.findFirst()).toMatchObject({ artistPart: null, artistPartBy: null });
    expect(await db.profileChange.count({ where: { target: { startsWith: "artist:" } } })).toBe(0);
  });

  it("deleting the account leaves none of their words or files, also after staff undid something", async () => {
    await save(words("Write to me", { contact: { kind: "email", value: "private@example.org" } }));
    await save(words("Again"), words("Write to me", { contact: { kind: "email", value: "private@example.org" } }));
    await paint();
    const { changes } = await mine();
    switchTo(page.staff);
    expect((await staffUndo(request("POST", { changeId: changes[1].id }), params({ id: page.profileId }))).status).toBe(200);
    await end(page.claimId);
    switchTo(page.owner);
    expect((await deleteAccount(request("DELETE"))).status).toBe(200);
    expect(JSON.stringify(await db.profileChange.findMany())).not.toContain("private@example.org");
    expect(await files()).toEqual([]);
    expect(await db.artistClaim.count()).toBe(0);
  });

  it("deletes the paintings of a former owner after 30 days, unless they are approved again", async () => {
    await paint("Mine");
    switchTo(page.staff);
    await end(page.claimId);
    const later = () => db.profileChange.updateMany({ where: { action: "end verification" }, data: { createdAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) } });
    await deleteOldPaintings();
    expect(await files()).toHaveLength(2);
    await db.artistClaim.updateMany({ data: { status: "PENDING" } });
    await approve(page.claimId);
    await later();
    await deleteOldPaintings();
    expect(await titles()).toEqual(["Mine"]);
    await end(page.claimId);
    await later();
    await deleteOldPaintings();
    expect(await files()).toEqual([]);
    expect(await db.profileImage.count()).toBe(0);
  });

  it("deletes a former owner's paintings also when somebody else keeps the page now", async () => {
    await paint("Old owner");
    switchTo(page.staff);
    await end(page.claimId);
    const next = await createUser();
    await approve((await openClaim(page.artistId, next.id)).id);
    switchTo(next);
    await paint("New owner");
    await db.profileChange.updateMany({ where: { action: "end verification" }, data: { createdAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) } });
    await deleteOldPaintings();
    expect((await db.profileImage.findMany()).map((image) => image.title)).toEqual(["New owner"]);
  });

  it("a returning artist's links are in the lists again", async () => {
    await save(words("", { links: [{ platform: "website", url: "https://new.example.org" }] }));
    switchTo(page.staff);
    await end(page.claimId);
    await db.artistClaim.updateMany({ data: { status: "PENDING" } });
    await approve(page.claimId);
    expect((await db.artist.findUnique({ where: { id: page.artistId } }))?.website).toBe("https://new.example.org");
  });

  it("staff must end the verification before the page becomes historical", async () => {
    switchTo(page.staff);
    const at = () => params({ id: page.profileId });
    const source = await db.profileSource.create({ data: { profileId: page.profileId, level: "PRESS", title: "Paper", url: SITE, readAt: new Date() } });
    const text = { kind: "HISTORICAL", summary: "Painted rivers.", biography: [{ heading: "Life", text: `Grew up here.[source:${source.id}]` }] };
    await changeProfileRoute(request("PATCH", text), at());
    await changeProfileRoute(request("PATCH", { state: "IN_REVIEW" }), at());
    const tryPublish = async () => publish(request("POST", { seen: (await (await readProfile(request("GET"), at())).json()).data.updatedAt }), at());
    const refused = await tryPublish();
    expect([refused.status, (await refused.json()).error]).toEqual([409, expect.stringContaining("End the verification")]);
    await end(page.claimId);
    expect((await tryPublish()).status).toBe(200);
  });

  it("can be ended after the page was taken down", async () => {
    switchTo(page.staff);
    expect((await takeDown(request("DELETE", { reason: "Not the artist" }), params({ id: page.profileId }))).status).toBe(200);
    expect((await readOwner(request("GET"), params({ id: page.profileId }))).status).toBe(200);
    expect((await end(page.claimId)).status).toBe(200);
  });

  it("adds paintings with their right recorded", async () => {
    expect((await paint("No permission", { permission: "" })).status).toBe(400);
    expect((await paint("")).status).toBe(400);
    expect((await paint("Future", { year: "2999" })).status).toBe(400);
    expect(await files()).toEqual([]);
    expect((await paint()).status).toBe(201);
    expect(await db.profileImage.findFirst()).toMatchObject({
      right: "ARTIST_PROVIDED", credit: "© Test Painter", artistUserId: page.owner.id, rightNote: expect.stringContaining("Added by the artist on"),
    });
    expect(await files()).toHaveLength(2);
    expect((await live()).profile.images[0]).toMatchObject({ byArtist: true, title: "Harbour", note: "38 x 56 cm", licence: null });
  });

  it("shows at most 24 paintings", async () => {
    const data = { profileId: page.profileId, artistUserId: page.owner.id, role: "PAINTING" as const, right: "ARTIST_PROVIDED" as const, url: "/uploads/profiles/x.webp", width: 900, height: 600, title: "P", credit: "© P" };
    await db.profileImage.createMany({ data: Array.from({ length: 24 }, () => data) });
    expect((await paint()).status).toBe(409);
    expect(await files()).toEqual([]);
  });

  it("changes, orders and removes paintings, and each can be undone", async () => {
    const [first, second] = [await idOf(await paint("One")), await idOf(await paint("Two"))];
    const change = (id: string, body: object) => changePainting(request("PATCH", body), params({ id }));
    expect((await change(second, { move: "earlier" })).status).toBe(200);
    expect(await titles()).toEqual(["Two", "One"]);
    await undoLast();
    expect(await titles()).toEqual(["One", "Two"]);

    expect((await change(first, { title: "Uno", credit: "Somebody else" })).status).toBe(400);
    expect((await change(first, { title: "Uno" })).status).toBe(200);
    await undoLast();
    expect(await titles()).toEqual(["One", "Two"]);

    expect((await change(first, { cover: true })).status).toBe(200);
    expect((await live()).profile.images[0].cover).toBe(true);
    expect((await removePainting(request("DELETE"), params({ id: first }))).status).toBe(200);
    expect(await titles()).toEqual(["Two"]);
    expect((await live()).profile.images.some((image) => image.cover)).toBe(false);
    expect((await undoLast()).status).toBe(200);
    expect(await titles()).toEqual(["One", "Two"]);
    expect((await undoLast()).status).toBe(200);
    expect(await titles()).toEqual(["Two"]);
  });

  it("refuses a narrow painting as the page header", async () => {
    const id = await idOf(await paint("Small", { width: 900 }));
    expect((await changePainting(request("PATCH", { cover: true }), params({ id }))).status).toBe(400);
  });

  it("deletes the files of paintings removed over 30 days ago", async () => {
    const id = await idOf(await paint("Old"));
    await removePainting(request("DELETE"), params({ id }));
    expect(await files()).toHaveLength(2);
    const { changes } = await mine();
    await db.profileImage.updateMany({ data: { removedAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) } });
    await paint("New");
    expect(await files()).toHaveLength(2);
    const answer = await undo(request("POST", { changeId: changes[0].id }));
    expect([answer.status, (await answer.json()).error]).toEqual([409, "This painting is no longer stored"]);
  });

  it("the daily job deletes them too, when the artist never comes back", async () => {
    await removePainting(request("DELETE"), params({ id: await idOf(await paint("Old")) }));
    const daily = (secret: string) => dailyJob(new NextRequest("http://test.local/", { method: "POST", headers: { "x-cron-secret": secret } }));
    vi.stubEnv("CRON_SECRET", "test-only");
    await daily("test-only");
    expect(await files()).toHaveLength(2);
    await db.profileImage.updateMany({ data: { removedAt: new Date(Date.now() - 31 * 24 * 60 * 60 * 1000) } });
    expect((await daily("wrong")).status).toBe(401);
    expect(await files()).toHaveLength(2);
    expect((await daily("test-only")).status).toBe(200);
    expect(await files()).toEqual([]);
  });

  it("undoes text, and the undo is in the history too", async () => {
    await save(words("First"));
    await save(words("Second"), words("First"));
    await undoLast();
    expect((await live()).statement).toBe("First");
    expect((await mine()).changes).toHaveLength(3);
    await undoLast();
    expect((await live()).statement).toBe("Second");
  });

  it("keeps pages apart", async () => {
    const id = await idOf(await paint("Mine"));
    await save(words("Mine"));
    const { changes } = await mine();
    const other = await verified();
    expect(other.profileId).not.toBe(page.profileId);
    expect((await undo(request("POST", { changeId: changes[0].id }))).status).toBe(404);
    expect((await changePainting(request("PATCH", { title: "Taken" }), params({ id }))).status).toBe(404);
    expect((await removePainting(request("DELETE"), params({ id }))).status).toBe(404);
    expect(await titles()).toEqual(["Mine"]);
  });

  it("lets staff undo a change and remove a painting for good, but not edit it", async () => {
    await save(words("Buy my prints"));
    const id = await idOf(await paint());
    const { changes } = await mine();
    const at = params({ id: page.profileId, imageId: id });
    expect((await staffUndo(request("POST", { changeId: changes[1].id }), params({ id: page.profileId }))).status).toBe(403);
    switchTo(page.staff);
    expect((await staffUndo(request("POST", { changeId: changes[1].id }), params({ id: page.profileId }))).status).toBe(200);
    expect((await live()).statement).toBe("");
    expect((await staffChangeImage(request("PATCH", { title: "Changed" }), at)).status).toBe(404);
    expect((await staffRemoveImage(request("DELETE"), at)).status).toBe(200);
    expect(await titles()).toEqual([]);
    expect(await files()).toEqual([]);
    expect(await db.artistProfile.findFirst()).toMatchObject({ state: "PUBLISHED" });
    switchTo(page.owner);
    expect((await mine()).changes.map((change: { byStaff: boolean }) => change.byStaff)).toEqual([true, true, false, false]);
    expect((await undoLast()).status).toBe(409);
  });

  it("limits how often an artist can save", async () => {
    let last = EMPTY_PART;
    const answers: number[] = [];
    for (let i = 0; i < 61; i++) {
      const next = words(`Version ${i}`);
      answers.push((await save(next, last)).status);
      last = next;
    }
    expect(answers.slice(0, 60).every((status) => status === 200)).toBe(true);
    expect(answers[60]).toBe(429);
  });
});

describe("requests about facts", () => {
  const AWARD = { title: "Gold medal", organisation: "Watercolour Society", year: 2020 };
  let page: Awaited<ReturnType<typeof verified>>;
  let factId: string;
  beforeEach(async () => {
    page = await verified();
    const value = { text: "Australian" };
    factId = (await db.profileFact.create({ data: { profileId: page.profileId, kind: "NATIONALITY", value, status: "APPROVED" } })).id;
    const profile = await db.artistProfile.findUniqueOrThrow({ where: { id: page.profileId } });
    const fact = { id: factId, kind: "NATIONALITY", value, result: "CONFIRMED", sources: [], others: [] };
    await db.artistProfile.update({ where: { id: page.profileId }, data: { published: { ...(profile.published as object), facts: [fact] } } });
  });
  const ask = (body: object) => sendRequest(request("POST", body));
  const newAward = (more: object = {}) => ask({ kind: "NEW_FACT", factKind: "AWARD", value: AWARD, ...more });
  const dispute = (more: object = {}) => ask({ kind: "DISPUTE", factId, message: "I was born in New Zealand.", ...more });
  const answer = async (body: object) => {
    switchTo(page.staff);
    const { id } = await db.artistRequest.findFirstOrThrow({ orderBy: { createdAt: "desc" } });
    return answerRequest(request("PATCH", body), params({ id }));
  };
  const facts = async () => (await loadPublished(page.slug))!.profile.facts;

  it("a new award is a proposal without evidence, and never public by itself", async () => {
    expect((await newAward({ proofUrl: "https://example.org/winners" })).status).toBe(201);
    expect((await facts()).map((fact) => fact.kind)).toEqual(["NATIONALITY"]);
    expect((await answer({ action: "accept" })).status).toBe(200);
    expect(await db.profileFact.findFirst({ where: { kind: "AWARD" }, include: { evidence: true } })).toMatchObject({ status: "PROPOSED", value: AWARD, evidence: [] });
    expect((await facts()).map((fact) => fact.kind)).toEqual(["NATIONALITY"]);
    expect(await db.artistProfile.findUnique({ where: { id: page.profileId } })).toMatchObject({ state: "DRAFT" });
    expect(await db.notification.findFirst({ where: { type: "ARTIST_REQUEST" } })).toMatchObject({ userId: page.owner.id, link: "/my-page" });
  });

  it("a dispute leaves the public fact until staff publish", async () => {
    expect((await dispute()).status).toBe(201);
    expect((await dispute()).status).toBe(409);
    expect(await db.profileFact.findUnique({ where: { id: factId } })).toMatchObject({ status: "APPROVED" });
    expect((await answer({ action: "accept", answer: "We will check it again." })).status).toBe(200);
    expect(await db.profileFact.findUnique({ where: { id: factId } })).toMatchObject({ status: "PROPOSED" });
    expect((await facts())[0].value.text).toBe("Australian");
  });

  it("declining needs an answer, which the artist can read, and changes nothing else", async () => {
    await dispute();
    expect((await answer({ action: "decline" })).status).toBe(400);
    expect((await answer({ action: "decline", answer: "Two registers say Australian." })).status).toBe(200);
    expect((await answer({ action: "accept" })).status).toBe(409);
    expect(await db.artistProfile.findUnique({ where: { id: page.profileId } })).toMatchObject({ state: "PUBLISHED" });
    switchTo(page.owner);
    expect((await (await myPage()).json()).data.requests).toEqual([expect.objectContaining({ status: "DECLINED", answer: "Two registers say Australian." })]);
  });

  it("requests close when the verification ends, so the next owner can ask", async () => {
    await dispute();
    switchTo(page.staff);
    await end(page.claimId);
    expect((await (await listRequests()).json()).data).toEqual([]);
    expect((await answer({ action: "accept" })).status).toBe(409);
    const next = await createUser();
    const claimed = await openClaim(page.artistId, next.id);
    await approve(claimed.id);
    switchTo(next);
    expect((await dispute()).status).toBe(201);
  });

  it.each([
    ["a birth as a new fact", { kind: "NEW_FACT", factKind: "BIRTH", value: { date: "1950" } }],
    ["a link as a new fact", { kind: "NEW_FACT", factKind: "LINK", value: { platform: "website", url: SITE } }],
    ["a fact with a missing field", { kind: "NEW_FACT", factKind: "AWARD", value: { title: "Gold" } }],
    ["a dispute without words", { kind: "DISPUTE", message: "wrong" }], ["an unknown kind", { kind: "OTHER" }],
    ["a script address", { kind: "NEW_FACT", factKind: "AWARD", value: AWARD, proofUrl: "javascript:alert(1)" }],
  ])("refuses %s", async (_name, body) => expect((await ask(body)).status).toBe(400));

  it("refuses a fact from another page", async () => {
    const other = await db.artistProfile.create({ data: { name: "O", slug: "o", kind: "LIVING" } });
    const foreign = await db.profileFact.create({ data: { profileId: other.id, kind: "NAME", value: { text: "O" } } });
    expect((await dispute({ factId: foreign.id })).status).toBe(404);
  });

  it("is late after seven days", async () => {
    await dispute();
    await newAward();
    await db.artistRequest.updateMany({ where: { kind: "DISPUTE" }, data: { createdAt: new Date(Date.now() - 7.1 * 24 * 60 * 60 * 1000) } });
    switchTo(page.staff);
    const { data } = await (await listRequests()).json();
    expect(data.map((item: { kind: string; late: boolean }) => [item.kind, item.late])).toEqual([["DISPUTE", true], ["NEW_FACT", false]]);
  });

  it("refuses the 31st open request", async () => {
    const data = { profileId: page.profileId, userId: page.owner.id, kind: "NEW_FACT" as const, message: "" };
    await db.artistRequest.createMany({ data: Array.from({ length: 30 }, () => data) });
    expect((await newAward()).status).toBe(429);
  });

  it.each(["USER", "EDITOR"] as const)("%s cannot read or answer requests", async (role) => {
    await dispute();
    const { id } = await db.artistRequest.findFirstOrThrow();
    await signInAs(role);
    expect((await listRequests()).status).toBe(403);
    expect((await answerRequest(request("PATCH", { action: "accept" }), params({ id }))).status).toBe(403);
    expect((await newAward()).status).toBe(403);
  });
});

describe("status for the screens", () => {
  const mineOnly = () => listClaims(new NextRequest("http://test.local/api/artist-claims?mine=true"));

  it("a member sees the state of their own last claim only", async () => {
    signOut();
    expect((await mineOnly()).status).toBe(401);
    const page = await painter();
    await openClaim(page.artistId, (await createUser()).id);
    const person = await signInAs("USER");
    expect((await (await mineOnly()).json()).data).toBeNull();
    await openClaim(page.artistId, person.id);
    expect((await (await mineOnly()).json()).data).toEqual({ status: "PENDING", keeps: false, artist: { name: "Test Painter", slug: page.slug } });
  });

  it("the page a person keeps comes before a later claim", async () => {
    const page = await verified();
    await openClaim((await painter()).artistId, page.owner.id, { status: "REJECTED" });
    expect((await (await mineOnly()).json()).data).toMatchObject({ keeps: true, artist: { slug: page.slug } });
  });

  it("staff see who keeps a page, and members do not", async () => {
    const page = await verified();
    expect((await (await mineOnly()).json()).data).toMatchObject({ status: "APPROVED", keeps: true });
    const read = () => readOwner(request("GET"), params({ id: page.profileId }));
    expect((await read()).status).toBe(403);
    switchTo(page.staff);
    expect((await (await read()).json()).data).toMatchObject({ claimId: page.claimId, name: page.owner.name, email: page.owner.email, proof: "WEBSITE_CODE", paintings: [], changes: [] });
    await end(page.claimId);
    expect((await (await read()).json()).data).toBeNull();
  });
});
