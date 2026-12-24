import { beforeEach, describe, expect, it } from "vitest";
import { DELETE as endVerification, PATCH as answerClaim } from "@/app/api/artist-claims/[id]/route";
import { GET as listClaims, POST as send } from "@/app/api/artist-claims/route";
import { POST as proposeEdit } from "@/app/api/edits/route";
import { GET as entity } from "@/app/api/entity/route";
import { DELETE as deleteProfile } from "@/app/api/admin/profiles/[id]/route";
import { db } from "@/lib/db";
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
