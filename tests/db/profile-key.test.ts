import bcrypt from "bcryptjs";
import fs from "fs/promises";
import os from "os";
import path from "path";
import sharp from "sharp";
import { NextRequest } from "next/server";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as createKey } from "@/app/api/admin/api-keys/route";
import { GET as list, POST as create } from "@/app/api/admin/profiles/route";
import { DELETE as remove, GET as read, PATCH as change } from "@/app/api/admin/profiles/[id]/route";
import { DELETE as takeDown, POST as publish } from "@/app/api/admin/profiles/[id]/publish/route";
import { POST as addSource } from "@/app/api/admin/profiles/[id]/sources/route";
import { DELETE as removeSource, PATCH as changeSource } from "@/app/api/admin/profiles/[id]/sources/[sourceId]/route";
import { POST as addFact } from "@/app/api/admin/profiles/[id]/facts/route";
import { POST as approveAll } from "@/app/api/admin/profiles/[id]/facts/approve/route";
import { DELETE as removeFact, PATCH as changeFact } from "@/app/api/admin/profiles/[id]/facts/[factId]/route";
import { POST as addEvidence } from "@/app/api/admin/profiles/[id]/facts/[factId]/evidence/route";
import { DELETE as removeEvidence } from "@/app/api/admin/profiles/[id]/facts/[factId]/evidence/[evidenceId]/route";
import { POST as addImage } from "@/app/api/admin/profiles/[id]/images/route";
import { PUT as replaceImage, DELETE as removeImage, PATCH as changeImage } from "@/app/api/admin/profiles/[id]/images/[imageId]/route";
import { GET as readOwner } from "@/app/api/admin/profiles/[id]/owner/route";
import { POST as undo } from "@/app/api/admin/profiles/[id]/undo/route";
import { GET as claims } from "@/app/api/artist-claims/route";
import { db } from "@/lib/db";
import { createUser, params, request, signInAs, signOut } from "./helpers";

const TOKEN = `wk_${"a1b2c3d4".repeat(5)}`;
const hash = bcrypt.hashSync(TOKEN, 4);
const bearer = { Authorization: `Bearer ${TOKEN}` };
const send = (method: string, body?: unknown) => request(method, body, bearer);
const source = { level: "OFFICIAL", title: "Museum record", url: "https://museum.example.org/1", readAt: "2026-12-20" };
const quoted = (sourceId: string, more = {}) => ({ sourceId, stance: "SUPPORTS", quote: "Born 1775", ...more });

async function giveKey(permissions = ["profiles"], role: "APPROVER" | "SUPER_ADMIN" | "EDITOR" = "SUPER_ADMIN") {
  const user = await createUser(role);
  const key = await db.apiKey.create({ data: { name: "Research", keyHash: hash, keyPrefix: TOKEN.slice(0, 11), permissions, userId: user.id } });
  return { user, key };
}
async function picture(details: object) {
  const form = new FormData();
  const data = await sharp({ create: { width: 1600, height: 900, channels: 3, background: "#789" } }).jpeg().toBuffer();
  form.set("file", new File([new Uint8Array(data)], "a.jpg", { type: "image/jpeg" }));
  form.set("details", JSON.stringify({ role: "PAINTING", title: "River", credit: "Museum", ...details }));
  return new NextRequest("http://test.local/", { method: "POST", body: form, headers: bearer });
}
const idIn = async (response: Response) => ((await response.json()) as { data: { id: string } }).data.id;

let uploads: string;
beforeAll(async () => void vi.stubEnv("UPLOAD_DIR", (uploads = await fs.mkdtemp(path.join(os.tmpdir(), "key-")))));
afterAll(() => fs.rm(uploads, { recursive: true, force: true }));

describe("a key that prepares artist profiles", () => {
  let id: string;
  const at = <T extends object>(more?: T) => params({ id, ...(more as T) });
  beforeEach(async () => {
    signOut();
    await giveKey();
    id = await idIn(await create(send("POST", { name: "J.M.W. Turner", kind: "HISTORICAL" })));
  });

  it("prepares a whole draft and sends it to review, and history names the key", async () => {
    const sourceId = await idIn(await addSource(send("POST", source), at()));
    const factId = await idIn(await addFact(send("POST", { kind: "BIRTH", value: { date: "1775" } }), at()));
    expect((await addEvidence(send("POST", quoted(sourceId, { originalRecord: true })), at({ factId }))).status).toBe(201);
    expect((await changeSource(send("PATCH", { publisher: "Museum" }), at({ sourceId }))).status).toBe(200);
    expect((await changeFact(send("PATCH", { value: { date: "1775-04-23" } }), at({ factId }))).status).toBe(200);
    const imageId = await idIn(await addImage(await picture({ right: "PUBLIC_DOMAIN" }), at()));
    expect((await changeImage(send("PATCH", { cover: true }), at({ imageId }))).status).toBe(200);
    const text = { summary: "A painter.", biography: [{ heading: "Life", text: `Born in London.[source:${sourceId}]` }] };
    expect((await change(send("PATCH", text), at())).status).toBe(200);
    expect((await change(send("PATCH", { state: "IN_REVIEW" }), at())).status).toBe(200);
    expect((await (await read(send("GET"), at())).json()).data).toMatchObject({ state: "IN_REVIEW", problems: [], live: false });
    expect((await (await list(send("GET"))).json()).data).toHaveLength(1);
    const changes = await db.profileChange.findMany();
    expect(changes.length).toBeGreaterThan(8);
    expect(changes.every((item) => item.via === "Research")).toBe(true);
  });

  it("cannot approve, publish, take down, delete, or act for people", async () => {
    const sourceId = await idIn(await addSource(send("POST", source), at()));
    const factId = await idIn(await addFact(send("POST", { kind: "BIRTH", value: { date: "1775" } }), at()));
    const evidenceId = await idIn(await addEvidence(send("POST", quoted(sourceId, { originalRecord: true })), at({ factId })));
    const imageId = await idIn(await addImage(await picture({ right: "PUBLIC_DOMAIN" }), at()));
    const seen = (await db.artistProfile.findFirstOrThrow()).updatedAt.toISOString();

    expect((await changeFact(send("PATCH", { status: "APPROVED", seen }), at({ factId }))).status).toBe(403);
    const refused = [
      approveAll(send("POST", { seen }), at()), publish(send("POST", { seen }), at()), takeDown(send("DELETE", { reason: "x" }), at()),
      remove(send("DELETE"), at()), removeSource(send("DELETE"), at({ sourceId })), removeFact(send("DELETE"), at({ factId })),
      removeEvidence(send("DELETE"), at({ factId, evidenceId })), removeImage(send("DELETE"), at({ imageId })),
      readOwner(send("GET"), at()), undo(send("POST", { changeId: "x" }), at()), claims(send("GET")),
    ];
    expect((await Promise.all(refused)).map((response) => response.status)).toEqual(refused.map(() => 401));
    expect((await db.profileFact.findFirstOrThrow()).status).toBe("PROPOSED");
    expect(await db.profileImage.count()).toBe(1);
  });

  it.each(["ARTIST_PROVIDED", "PERMITTED"])("cannot say that an image is %s", async (right) => {
    expect((await addImage(await picture({ right, rightNote: "Agreed by email" }), at())).status).toBe(403);
    expect(await db.profileImage.count()).toBe(0);
  });

  it.each([
    ["another permission", () => db.apiKey.updateMany({ data: { permissions: ["read", "write", "delete"] } })],
    ["an ended key", () => db.apiKey.updateMany({ data: { enabled: false } })],
    ["an expired key", () => db.apiKey.updateMany({ data: { expiresAt: new Date(0) } })],
    ["an owner who is no longer staff", () => db.user.updateMany({ data: { role: "EDITOR" } })],
    ["a suspended owner", () => db.user.updateMany({ data: { suspendedAt: new Date() } })],
  ])("refuses %s", async (_name, spoil) => {
    await spoil();
    expect((await list(send("GET"))).status).toBeGreaterThanOrEqual(401);
    expect((await addSource(send("POST", source), at())).status).toBeGreaterThanOrEqual(401);
    expect(await db.profileSource.count()).toBe(0);
  });

  it.each(["ARTIST_PROVIDED", "PERMITTED"] as const)("cannot change the record of an image that is %s", async (right) => {
    const image = await db.profileImage.create({
      data: { profileId: id, role: "PAINTING", right, rightNote: "Asked by email in May", url: "/uploads/profiles/x.webp", width: 1600, height: 900, title: "River", credit: "The artist" },
    });
    for (const body of [{ rightNote: "The artist agreed to everything" }, { title: "Other" }, { cover: true }]) {
      expect((await changeImage(send("PATCH", body), at({ imageId: image.id }))).status).toBe(403);
    }
    expect((await replaceImage(await picture({}), at({ imageId: image.id }))).status).toBe(403);
    expect(await db.profileImage.findUnique({ where: { id: image.id } })).toEqual(image);
  });

  it("cannot bring back a fact that staff rejected", async () => {
    const factId = await idIn(await addFact(send("POST", { kind: "BIRTH", value: { date: "1775" } }), at()));
    expect((await changeFact(send("PATCH", { status: "REJECTED" }), at({ factId }))).status).toBe(200);
    expect((await changeFact(send("PATCH", { status: "PROPOSED" }), at({ factId }))).status).toBe(403);
  });

  it("a wrong key does not fall back to the person who is signed in", async () => {
    await signInAs("SUPER_ADMIN");
    expect((await list(request("GET", undefined, { Authorization: "Bearer wk_wrong" }))).status).toBe(401);
    expect((await list(request("GET"))).status).toBe(200);
  });
});

describe("approving facts together", () => {
  it("approves those that meet the rules, and leaves the rest", async () => {
    await signInAs("APPROVER");
    const id = await idIn(await create(request("POST", { name: "Turner", kind: "HISTORICAL" })));
    const at = params({ id });
    const sourceId = await idIn(await addSource(request("POST", source), at));
    const add = async (kind: string, value: object) => idIn(await addFact(request("POST", { kind, value }), at));
    const good = await add("NATIONALITY", { text: "English" });
    const bare = await add("AWARD", { title: "Medal", organisation: "Society" });
    const rejected = await add("TECHNIQUE", { text: "Oil" });
    await db.profileFact.update({ where: { id: rejected }, data: { status: "REJECTED" } });
    for (const factId of [good, rejected]) await addEvidence(request("POST", quoted(sourceId)), params({ id, factId }));
    await db.profileFact.update({ where: { id: rejected }, data: { status: "REJECTED" } });

    expect((await approveAll(request("POST", { seen: "2020-01-01T00:00:00.000Z" }), at)).status).toBe(409);
    const seen = (await db.artistProfile.findFirstOrThrow()).updatedAt.toISOString();
    const answer = await approveAll(request("POST", { seen }), at);
    expect((await answer.json()).data).toEqual({ id, approved: 1 });
    const status = async (factId: string) => (await db.profileFact.findUniqueOrThrow({ where: { id: factId } })).status;
    expect([await status(good), await status(bare), await status(rejected)]).toEqual(["APPROVED", "PROPOSED", "REJECTED"]);
  });
});

it("super admins can make a key for artist profiles", async () => {
  await signInAs("SUPER_ADMIN");
  const made = await (await createKey(request("POST", { name: "Research", permissions: ["profiles", "everything"] }))).json();
  expect(made.permissions).toEqual(["profiles"]);
});
