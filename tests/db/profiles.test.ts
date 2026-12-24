import type { UserRole } from "@prisma/client";
import { beforeEach, describe, expect, it } from "vitest";
import { GET as list, POST as create } from "@/app/api/admin/profiles/route";
import { GET as read, PATCH as change } from "@/app/api/admin/profiles/[id]/route";
import { db } from "@/lib/db";
import { params, request, signInAs, signOut } from "./helpers";

const addProfile = (name = "Test Painter") =>
  db.artistProfile.create({ data: { name, slug: name.toLowerCase().replace(/ /g, "-"), kind: "LIVING" } });
const addSource = (profileId: string, level: "PRESS" | "ARTIST" = "PRESS") =>
  db.profileSource.create({ data: { profileId, level, title: "Paper", url: "https://example.org", readAt: new Date() } });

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
      list(), create(request("POST", { name: "B", kind: "LIVING" })),
      read(request("GET"), params({ id })), change(request("PATCH", { summary: "x" }), params({ id })),
    ]);
    const statuses = async () => (await attempts()).map((response) => response.status);

    signOut();
    expect(await statuses()).toEqual([401, 401, 401, 401]);
    for (const role of ["USER", "EDITOR", "COMMUNITY_ADMIN"] as UserRole[]) {
      await signInAs(role);
      expect(await statuses(), role).toEqual([403, 403, 403, 403]);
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

    it("lists how many facts still need sources", async () => {
      const { id } = await addProfile();
      await db.profileFact.create({ data: { profileId: id, kind: "AWARD", value: { title: "a", organisation: "b" } } });
      expect((await (await list()).json()).data).toMatchObject([{ id, name: "Test Painter", facts: 1, blocked: 1 }]);
    });
  });
});
