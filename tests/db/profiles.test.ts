import { randomUUID } from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { Prisma, type UserRole } from "@prisma/client";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { GET as list, POST as create } from "@/app/api/admin/profiles/route";
import { DELETE as remove, GET as read, PATCH as change } from "@/app/api/admin/profiles/[id]/route";
import { POST as addFact } from "@/app/api/admin/profiles/[id]/facts/route";
import { DELETE as removeFact, PATCH as changeFact } from "@/app/api/admin/profiles/[id]/facts/[factId]/route";
import { POST as addEvidence } from "@/app/api/admin/profiles/[id]/facts/[factId]/evidence/route";
import { DELETE as removeEvidence } from "@/app/api/admin/profiles/[id]/facts/[factId]/evidence/[evidenceId]/route";
import { POST as addImage } from "@/app/api/admin/profiles/[id]/images/route";
import { DELETE as removeImage, PATCH as changeImage } from "@/app/api/admin/profiles/[id]/images/[imageId]/route";
import { POST as postSource } from "@/app/api/admin/profiles/[id]/sources/route";
import { DELETE as removeSource, PATCH as changeSource } from "@/app/api/admin/profiles/[id]/sources/[sourceId]/route";
import { db } from "@/lib/db";
import { params, request, signInAs, signOut } from "./helpers";

const addProfile = (name = "Test Painter") =>
  db.artistProfile.create({ data: { name, slug: name.toLowerCase().replace(/ /g, "-"), kind: "LIVING" } });
const addSource = (profileId: string, level: "PRESS" | "ARTIST" = "PRESS") =>
  db.profileSource.create({ data: { profileId, level, title: "Paper", url: `https://example.org/${randomUUID()}`, readAt: new Date() } });

describe("profile records", () => {
  it("deleting a profile removes its facts, sources and images but keeps the artist", async () => {
    const artist = await db.artist.create({ data: { name: "A", slug: "a" } });
    const profile = await db.artistProfile.create({
      data: { artistId: artist.id, name: "A", slug: "a", kind: "HISTORICAL" },
    });
    const source = await db.profileSource.create({
      data: { profileId: profile.id, level: "PRESS", title: "Paper", url: "https://example.org", readAt: new Date() },
    });
    await db.profileFact.create({
      data: {
        profileId: profile.id, kind: "NAME", value: { text: "A" },
        evidence: { create: { sourceId: source.id, quote: "A" } },
      },
    });
    await db.profileImage.create({
      data: {
        profileId: profile.id, role: "PAINTING", right: "PUBLIC_DOMAIN", url: "/uploads/profiles/a.webp",
        width: 1, height: 1, title: "T", credit: "C",
      },
    });

    await db.artistProfile.delete({ where: { id: profile.id } });

    const left = await Promise.all([
      db.profileSource.count(), db.profileFact.count(), db.factEvidence.count(), db.profileImage.count(),
    ]);
    expect(left).toEqual([0, 0, 0, 0]);
    expect(await db.artist.count()).toBe(1);
  });
});

describe("profiles", () => {
  it("are closed to everyone but staff", async () => {
    const { id } = await addProfile();
    const attempts = () => Promise.all([
      list(request("GET")), create(request("POST", { name: "B", kind: "LIVING" })),
      read(request("GET"), params({ id })), change(request("PATCH", { summary: "x" }), params({ id })),
      remove(request("DELETE"), params({ id })),
    ]);
    const statuses = async () => (await attempts()).map((response) => response.status);

    signOut();
    expect(await statuses()).toEqual([401, 401, 401, 401, 401]);
    for (const role of ["USER", "EDITOR", "COMMUNITY_ADMIN"] as UserRole[]) {
      await signInAs(role);
      expect(await statuses(), role).toEqual([403, 403, 403, 403, 403]);
    }
    expect(await db.artistProfile.count()).toBe(1);
    expect((await db.artistProfile.findUniqueOrThrow({ where: { id } })).summary).toBeNull();
  });

  describe("for staff", () => {
    beforeEach(async () => void (await signInAs("APPROVER")));

    it("starts from an existing artist, once", async () => {
      const artist = await db.artist.create({ data: { name: "Old Master", slug: "old-master", birthYear: 1775, deathYear: 1851 } });
      const response = await create(request("POST", { artistId: artist.id }));
      expect(response.status).toBe(201);
      expect((await response.json()).data).toMatchObject({ name: "Old Master", slug: "old-master", kind: "HISTORICAL", state: "DRAFT" });
      expect((await create(request("POST", { artistId: artist.id }))).status).toBe(409);
      expect((await create(request("POST", { artistId: "missing" }))).status).toBe(404);
    });

    it("gives a new name an address no artist or profile uses", async () => {
      await db.artist.create({ data: { name: "Jane Doe", slug: "jane-doe" } });
      const slugs = [];
      for (let i = 0; i < 2; i++) {
        slugs.push((await (await create(request("POST", { name: "Jane Doe", kind: "LIVING" }))).json()).data.slug);
      }
      expect(slugs).toEqual(["jane-doe-1", "jane-doe-2"]);
      expect(await db.artist.count()).toBe(1);
    });

    it.each([[{}], [{ name: " ", kind: "LIVING" }], [{ name: "A" }], [{ name: "A", kind: "GHOST" }], [null]])(
      "refuses to create from %o", async (body) => {
        expect((await create(request("POST", body))).status).toBe(400);
      });

    it("saves writing and keeps the history", async () => {
      const { id } = await addProfile();
      const source = await addSource(id);
      const biography = [{ heading: "Early life", text: `Born in 1952. [source:${source.id}]` }];
      const response = await change(request("PATCH", { summary: "A painter.", biography, state: "IN_REVIEW" }), params({ id }));
      expect(response.status).toBe(200);
      const saved = (await (await read(request("GET"), params({ id }))).json()).data;
      expect(saved).toMatchObject({ summary: "A painter.", biography, state: "IN_REVIEW", sources: [{ id: source.id }] });
      expect(await db.profileChange.findMany({ select: { action: true, target: true, before: true } })).toEqual([
        { action: "update", target: "profile", before: { summary: null, biography: [], state: "DRAFT" } },
      ]);
    });

    it("refuses sources of another profile, publishing and unknown fields", async () => {
      const { id } = await addProfile();
      const foreign = await addSource((await addProfile("Other")).id);
      for (const body of [
        { summary: `x [source:${foreign.id}]` }, { state: "PUBLISHED" }, { slug: "x" }, { name: "" }, { biography: {} }, {}, [],
      ]) {
        expect((await change(request("PATCH", body), params({ id }))).status, JSON.stringify(body)).toBe(400);
      }
      expect((await change(request("PATCH", { name: "x" }), params({ id: "missing" }))).status).toBe(404);
      expect(await db.profileChange.count()).toBe(0);
    });

    it("refuses writing based on text another person has replaced", async () => {
      const { id } = await addProfile();
      const biography = [{ heading: "Early life", text: "Mine" }];
      const save = (body: unknown) => change(request("PATCH", body), params({ id }));
      expect((await save({ biography, before: { biography: [] } })).status).toBe(200);
      const late = await save({ summary: "x", biography: [], before: { summary: "", biography: [] } });
      expect(late.status).toBe(409);
      expect((await save({ summary: "A painter.", before: { summary: null } })).status).toBe(200);
      expect((await save({ biography: [], before: { biography } })).status).toBe(200);
      expect((await save({ before: { biography } })).status).toBe(400);
      expect(await db.artistProfile.findUnique({ where: { id } })).toMatchObject({ summary: "A painter.", biography: [] });
    });

    it("names the profile that already uses an artist's address", async () => {
      await addProfile("Jane Doe");
      const artist = await db.artist.create({ data: { name: "Jane Doe", slug: "jane-doe" } });
      const response = await create(request("POST", { artistId: artist.id }));
      expect(response.status).toBe(409);
      expect((await response.json()).error).toContain("Jane Doe");
    });

    it("lists how many facts still need sources", async () => {
      const { id } = await addProfile();
      await db.profileFact.create({ data: { profileId: id, kind: "AWARD", value: { title: "a", organisation: "b" } } });
      expect((await (await list(request("GET"))).json()).data).toMatchObject([{ id, name: "Test Painter", facts: 1, blocked: 1 }]);
    });
  });
});

describe("facts and sources", () => {
  const award = { title: "Gold medal", organisation: "Society" };
  let id: string;
  let factId: string;
  let staff: { id: string };

  const fact = () => db.profileFact.findUniqueOrThrow({ where: { id: factId } });
  const seen = async () => (await db.artistProfile.findUniqueOrThrow({ where: { id } })).updatedAt.toISOString();
  const approve = async (screen?: string) =>
    changeFact(request("PATCH", { status: "APPROVED", seen: screen ?? (await seen()) }), params({ id, factId }));
  const cite = (sourceId: string, more = {}) =>
    addEvidence(request("POST", { sourceId, stance: "SUPPORTS", quote: "won the gold medal", ...more }), params({ id, factId }));

  beforeEach(async () => {
    staff = await signInAs("APPROVER");
    id = (await addProfile()).id;
    const response = await addFact(request("POST", { kind: "AWARD", value: award }), params({ id }));
    expect(response.status).toBe(201);
    factId = (await response.json()).data.id;
  });

  async function approved() {
    const sources = [await addSource(id), await addSource(id)];
    for (const source of sources) expect((await cite(source.id)).status).toBe(201);
    expect((await approve()).status).toBe(200);
    return sources;
  }

  it("an award with one newspaper cannot be approved", async () => {
    expect((await cite((await addSource(id)).id)).status).toBe(201);
    const response = await approve();
    expect(response.status).toBe(409);
    expect((await response.json()).reasons).not.toEqual([]);
    expect((await fact()).status).toBe("PROPOSED");
  });

  it("a second independent source allows approval", async () => {
    await approved();
    expect(await fact()).toMatchObject({ status: "APPROVED", approvedById: staff.id, approvedAt: expect.any(Date) });
  });

  describe("an approved fact returns to proposed when", () => {
    const proposed = async () => expect(await fact()).toMatchObject({ status: "PROPOSED", approvedById: null, approvedAt: null });

    it("a source is deleted", async () => {
      const [source] = await approved();
      expect((await removeSource(request("DELETE"), params({ id, sourceId: source.id }))).status).toBe(200);
      await proposed();
    });

    it("a source changes its origin group", async () => {
      const [source] = await approved();
      const response = await changeSource(request("PATCH", { originGroup: "wire" }), params({ id, sourceId: source.id }));
      expect(response.status).toBe(200);
      expect((await response.json()).data).toMatchObject({ originGroup: "wire", title: "Paper" });
      await proposed();
    });

    it("its value changes", async () => {
      await approved();
      const value = { ...award, title: "Silver medal" };
      expect((await changeFact(request("PATCH", { value }), params({ id, factId }))).status).toBe(200);
      await proposed();
      expect((await fact()).value).toEqual(value);
    });

    it("evidence is added or removed", async () => {
      await approved();
      const response = await cite((await addSource(id)).id, { stance: "CONTRADICTS", otherValue: "Silver" });
      await proposed();
      await approve();
      const evidenceId = (await response.json()).data.id;
      expect((await removeEvidence(request("DELETE"), params({ id, factId, evidenceId }))).status).toBe(200);
      await proposed();
    });

    it("the artist turns out to be living or historical", async () => {
      await change(request("PATCH", { kind: "HISTORICAL" }), params({ id }));
      const death = await (await addFact(request("POST", { kind: "DEATH", value: { date: "2020" } }), params({ id }))).json();
      factId = death.data.id;
      await approved();
      expect((await change(request("PATCH", { kind: "LIVING" }), params({ id }))).status).toBe(200);
      await proposed();
    });
  });

  it("approval is refused when the profile changed after the screen was loaded", async () => {
    for (let i = 0; i < 2; i++) await cite((await addSource(id)).id);
    const old = await seen();
    await changeFact(request("PATCH", { value: { ...award, year: 1999 } }), params({ id, factId }));
    expect((await approve(old)).status).toBe(409);
    expect((await changeFact(request("PATCH", { status: "APPROVED" }), params({ id, factId }))).status).toBe(409);
    expect((await fact()).status).toBe("PROPOSED");
    expect((await approve()).status).toBe(200);
  });

  it("moving a fact in the list keeps its approval", async () => {
    await approved();
    expect((await changeFact(request("PATCH", { position: 3 }), params({ id, factId }))).status).toBe(200);
    expect(await fact()).toMatchObject({ status: "APPROVED", position: 3 });
  });

  it("another profile's fact, source and evidence give 404 and stay unchanged", async () => {
    const [source] = await approved();
    const evidence = await db.factEvidence.findFirstOrThrow({ where: { sourceId: source.id } });
    const other = await addProfile("Other");
    const mine = { id: other.id, factId, sourceId: source.id, evidenceId: evidence.id };
    const foreign = await addSource(other.id);
    const history = await db.profileChange.count();

    const responses = [
      await changeFact(request("PATCH", { status: "REJECTED" }), params(mine)),
      await removeFact(request("DELETE"), params(mine)),
      await addEvidence(request("POST", { sourceId: foreign.id, stance: "SUPPORTS", quote: "x" }), params(mine)),
      await removeEvidence(request("DELETE"), params(mine)),
      await changeSource(request("PATCH", { title: "x" }), params(mine)),
      await removeSource(request("DELETE"), params(mine)),
      await cite(foreign.id),
    ];
    expect(responses.map((response) => response.status)).toEqual(Array(7).fill(404));
    expect((await fact()).status).toBe("APPROVED");
    expect(await db.factEvidence.count()).toBe(2);
    expect(await db.profileChange.count()).toBe(history);
  });

  it("a source used in the biography cannot be deleted", async () => {
    const source = await addSource(id);
    await change(request("PATCH", { biography: [{ heading: "a", text: `b [source:${source.id}]` }] }), params({ id }));
    expect((await removeSource(request("DELETE"), params({ id, sourceId: source.id }))).status).toBe(409);
    expect(await db.profileSource.count()).toBe(1);
  });

  it("checks new sources", async () => {
    const good = { level: "BOOK", title: "Book", isbn: "9780000000000", readAt: "2026-01-02" };
    const send = async (body: unknown) => (await postSource(request("POST", body), params({ id }))).status;
    expect(await send(good)).toBe(201);
    for (const bad of [
      { ...good, isbn: undefined }, { ...good, level: "BLOG" }, { ...good, title: " " }, { ...good, readAt: "soon" },
      { ...good, readAt: undefined }, { ...good, url: "javascript:alert(1)" }, { ...good, profileId: "x" },
    ]) {
      expect(await send(bad), JSON.stringify(bad)).toBe(400);
    }
  });

  it("checks new facts and evidence", async () => {
    expect((await addFact(request("POST", { kind: "AWARD", value: {} }), params({ id }))).status).toBe(400);
    expect((await addFact(request("POST", { kind: "GOSSIP", value: {} }), params({ id }))).status).toBe(400);
    const press = await addSource(id);
    expect((await cite(press.id, { quote: "" })).status).toBe(400);
    expect((await cite(press.id, { quote: "x".repeat(301) })).status).toBe(400);
    expect((await cite(press.id, { stance: "MAYBE" })).status).toBe(400);
    expect((await cite(press.id, { originalRecord: true })).status).toBe(400);
    expect((await changeFact(request("PATCH", { status: "APPROVED", value: award }), params({ id, factId }))).status).toBe(400);
    expect((await cite(press.id)).status).toBe(201);
    expect((await cite(press.id)).status).toBe(409);
  });

  it("is closed to everyone but staff", async () => {
    const source = await addSource(id);
    await signInAs("EDITOR");
    const all = { id, factId, sourceId: source.id, evidenceId: "x" };
    const responses = await Promise.all([
      addFact(request("POST", {}), params(all)), changeFact(request("PATCH", {}), params(all)),
      removeFact(request("DELETE"), params(all)), addEvidence(request("POST", {}), params(all)),
      removeEvidence(request("DELETE"), params(all)), postSource(request("POST", {}), params(all)),
      changeSource(request("PATCH", {}), params(all)), removeSource(request("DELETE"), params(all)),
    ]);
    expect(responses.map((response) => response.status)).toEqual(Array(8).fill(403));
  });
});

describe("images", () => {
  const commentary = {
    role: "PAINTING", right: "COMMENTARY", title: "Harbour", credit: "© Painter",
    sourceUrl: "https://example.org/harbour", note: "The washes are left to run together. ".repeat(3),
  };
  let id: string;
  let folder: string;
  let file: File;

  beforeAll(async () => {
    folder = await fs.mkdtemp(path.join(os.tmpdir(), "wcwiki-profiles-"));
    vi.stubEnv("UPLOAD_DIR", folder);
    const png = await sharp({ create: { width: 20, height: 10, channels: 3, background: "#456" } }).png().toBuffer();
    file = new File([new Uint8Array(png)], "harbour.png", { type: "image/png" });
  });
  afterAll(async () => {
    vi.unstubAllEnvs();
    await fs.rm(folder, { recursive: true });
  });
  beforeEach(async () => {
    await fs.rm(path.join(folder, "profiles"), { recursive: true, force: true });
    await signInAs("APPROVER");
    id = (await addProfile()).id;
  });

  const files = () => fs.readdir(path.join(folder, "profiles")).catch(() => []);
  const upload = (details: unknown = commentary, picture: File = file) => {
    const body = new FormData();
    body.set("file", picture);
    body.set("details", JSON.stringify(details));
    return addImage(new NextRequest("http://test.local/", { method: "POST", body }), params({ id }));
  };
  const seed = (count: number) =>
    db.profileImage.createMany({
      data: Array.from({ length: count }, () => ({
        ...commentary, role: "PAINTING" as const, right: "COMMENTARY" as const, profileId: id, url: "/uploads/profiles/x.webp", width: 1, height: 1,
      })),
    });

  it("stops at eight commentary images but still takes public domain ones", async () => {
    await seed(7);
    expect((await upload()).status).toBe(201);
    expect((await upload()).status).toBe(409);
    expect(await files()).toHaveLength(1);
    expect((await upload({ role: "PAINTING", right: "PUBLIC_DOMAIN", title: "Rigi", credit: "Museum" })).status).toBe(201);
  });

  it("takes one credited portrait beside the eight paintings, and neither can become the other", async () => {
    await seed(8);
    const portrait = { ...commentary, role: "PORTRAIT", note: null };
    expect((await upload(portrait)).status).toBe(201);
    expect((await upload(portrait)).status).toBe(409);
    expect((await upload()).status).toBe(409);
    const { id: imageId } = await db.profileImage.findFirstOrThrow({ where: { role: "PORTRAIT" } });
    const change = (body: object) => changeImage(request("PATCH", body), params({ id, imageId }));
    expect((await change({ role: "PAINTING", note: commentary.note })).status).toBe(400);
    expect((await change({ credit: "Photo: A. Friend" })).status).toBe(200);
  });

  it("saves only one of two sent at the same moment for the last place", async () => {
    await seed(7);
    const statuses = (await Promise.all([upload(), upload()])).map((response) => response.status).sort();
    expect(statuses).toEqual([201, 409]);
    expect(await db.profileImage.count()).toBe(8);
    expect(await files()).toHaveLength(1);
  });

  it("refuses bad details and files that are not pictures", async () => {
    expect((await upload({ ...commentary, note: "Nice" })).status).toBe(400);
    expect((await upload(commentary, new File(["<svg/>"], "a.svg", { type: "image/svg+xml" }))).status).toBe(400);
    expect((await upload(commentary, new File(["not a picture"], "a.png", { type: "image/png" }))).status).toBe(400);
    expect(await files()).toEqual([]);
  });

  it("changes details but never the right, then removes the file", async () => {
    const image = (await (await upload()).json()).data;
    const context = params({ id, imageId: image.id });
    const patch = (body: unknown) => changeImage(request("PATCH", body), context);
    expect((await patch({ title: "Harbour at dawn", year: 1999 })).status).toBe(200);
    expect(await db.profileImage.findFirst()).toMatchObject({ title: "Harbour at dawn", year: 1999, credit: "© Painter" });
    expect((await patch({ right: "PUBLIC_DOMAIN" })).status).toBe(400);
    expect((await patch({ note: "Nice" })).status).toBe(400);
    expect((await removeImage(request("DELETE"), context)).status).toBe(200);
    expect(await db.profileImage.count()).toBe(0);
    expect(await files()).toEqual([]);
  });

  it("deleting a draft profile removes its files, and a published one stays", async () => {
    await upload();
    await db.artistProfile.update({ where: { id }, data: { published: {} } });
    expect((await remove(request("DELETE"), params({ id }))).status).toBe(409);
    expect(await files()).toHaveLength(1);
    await db.artistProfile.update({ where: { id }, data: { published: Prisma.DbNull } });
    expect((await remove(request("DELETE"), params({ id }))).status).toBe(200);
    expect(await db.artistProfile.count()).toBe(0);
    expect(await files()).toEqual([]);
    expect((await remove(request("DELETE"), params({ id }))).status).toBe(404);
  });

  it("another profile's image gives 404, and others are refused", async () => {
    const image = (await (await upload()).json()).data;
    const other = await addProfile("Other");
    const wrong = params({ id: other.id, imageId: image.id });
    expect((await changeImage(request("PATCH", { title: "x" }), wrong)).status).toBe(404);
    expect((await removeImage(request("DELETE"), wrong)).status).toBe(404);
    await signInAs("EDITOR");
    expect((await upload()).status).toBe(403);
    expect((await removeImage(request("DELETE"), params({ id, imageId: image.id }))).status).toBe(403);
    expect(await files()).toHaveLength(1);
  });
});
