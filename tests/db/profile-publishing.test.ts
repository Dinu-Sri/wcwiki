import bcrypt from "bcryptjs";
import fs from "fs/promises";
import os from "os";
import path from "path";
import { Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as create } from "@/app/api/admin/profiles/route";
import { DELETE as removeProfile, GET as read, PATCH as change } from "@/app/api/admin/profiles/[id]/route";
import { DELETE as takeDown, POST as publish } from "@/app/api/admin/profiles/[id]/publish/route";
import { POST as addImage } from "@/app/api/admin/profiles/[id]/images/route";
import { PUT as replaceImage, DELETE as removeImage, PATCH as changeImage } from "@/app/api/admin/profiles/[id]/images/[imageId]/route";
import { PATCH as reviewEdit } from "@/app/api/admin/edits/route";
import { PATCH as answerReport } from "@/app/api/admin/profile-reports/[id]/route";
import { GET as listReports } from "@/app/api/admin/profile-reports/route";
import { POST as proposeEdit } from "@/app/api/edits/route";
import { POST as sendReport } from "@/app/api/profile-reports/route";
import { GET as serveUpload } from "@/app/api/uploads/[...path]/route";
import { DELETE as deleteArtist, PATCH as patchArtist } from "@/app/api/v1/artists/[id]/route";
import sitemap from "@/app/sitemap";
import { db } from "@/lib/db";
import { loadPreview, loadPublished } from "@/lib/profiles/load";
import { loadFull } from "@/lib/profiles/publish";
import { buildPublished } from "@/lib/profiles/published";
import { removeArtist, syncArtist } from "@/lib/search/sync";
import { params, request, signInAs, signOut } from "./helpers";

const NOTE = "The washes are left to run together so the harbour dissolves into light. ".repeat(2);

let folder: string;
beforeAll(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), "wcwiki-publishing-"));
  vi.stubEnv("UPLOAD_DIR", folder);
});
afterAll(async () => {
  vi.unstubAllEnvs();
  await fs.rm(folder, { recursive: true });
});
beforeEach(async () => void (await signInAs("APPROVER")));

const files = (): Promise<string[]> => fs.readdir(path.join(folder, "profiles")).catch(() => []);

describe("starting from an artist", () => {
  const start = async (data: object) => {
    const artist = await db.artist.create({ data: { name: "Old Master", slug: "old-master", ...data } });
    const { data: profile } = await (await create(request("POST", { artistId: artist.id }))).json();
    return db.artistProfile.findUniqueOrThrow({
      where: { id: profile.id }, include: { sources: true, facts: { include: { evidence: true }, orderBy: { createdAt: "asc" } } },
    });
  };

  it("copies known details as proposed facts", async () => {
    const profile = await start({
      nationality: "English", birthYear: 1775, deathYear: 1851, website: "https://example.org/master",
      socialLinks: { instagram: "https://www.instagram.com/master", youtube: "", x: "not a link" },
    });
    expect(profile.facts.map(({ kind, value }) => [kind, value])).toEqual(expect.arrayContaining([
      ["NAME", { text: "Old Master" }], ["NATIONALITY", { text: "English" }],
      ["BIRTH", { date: "1775" }], ["DEATH", { date: "1851" }],
      ["LINK", { platform: "website", url: "https://example.org/master" }],
      ["LINK", { platform: "instagram", url: "https://www.instagram.com/master" }],
    ]));
    expect(profile.facts).toHaveLength(6);
    expect(profile.facts.every((fact) => fact.status === "PROPOSED" && !fact.evidence.length)).toBe(true);
  });

  it("turns references into lead sources and skips those without an address", async () => {
    const profile = await start({
      references: [{ title: "Encyclopedia", url: "https://example.org/e", author: "A. Writer" }, { title: "No address" }],
    });
    expect(profile.sources).toEqual([expect.objectContaining({ title: "Encyclopedia", level: "LEAD", author: "A. Writer" })]);
  });
});

describe("image covers and sizes", () => {
  let id: string;
  beforeEach(async () => {
    await fs.rm(path.join(folder, "profiles"), { recursive: true, force: true });
    id = (await db.artistProfile.create({ data: { name: "P", slug: "p", kind: "HISTORICAL" } })).id;
  });
  const upload = async (width: number, right = "PUBLIC_DOMAIN") => {
    const png = await sharp({ create: { width, height: 100, channels: 3, background: "#456" } }).png().toBuffer();
    const body = new FormData();
    body.set("file", new File([new Uint8Array(png)], "a.png", { type: "image/png" }));
    body.set("details", JSON.stringify({ role: "PAINTING", right, title: "Harbour", credit: "Museum", sourceUrl: "https://example.org/h", note: NOTE }));
    return (await (await addImage(new NextRequest("http://test.local/", { method: "POST", body }), params({ id }))).json()).data;
  };
  const setCover = (imageId: string, cover = true) => changeImage(request("PATCH", { cover }), params({ id, imageId }));

  it("only one image is the cover", async () => {
    const [first, second] = [await upload(1300), await upload(1300)];
    expect((await setCover(first.id)).status).toBe(200);
    expect((await setCover(second.id)).status).toBe(200);
    expect(await db.profileImage.findMany({ where: { cover: true }, select: { id: true } })).toEqual([{ id: second.id }]);
    expect((await setCover(second.id, false)).status).toBe(200);
    expect(await db.profileImage.count({ where: { cover: true } })).toBe(0);
  });

  it("a commentary image or a narrow image cannot be the cover", async () => {
    expect((await setCover((await upload(1300, "COMMENTARY")).id)).status).toBe(400);
    expect((await setCover((await upload(1100)).id)).status).toBe(400);
    expect(await db.profileImage.count({ where: { cover: true } })).toBe(0);
  });

  it("keeps a small copy of a wide image and deletes both", async () => {
    const image = await upload(1300);
    expect(await files()).toHaveLength(2);
    const small = await fs.readFile(path.join(folder, "profiles", path.basename(image.url).replace(".webp", "-960.webp")));
    expect((await sharp(small).metadata()).width).toBe(960);
    await removeImage(request("DELETE"), params({ id, imageId: image.id }));
    expect(await files()).toEqual([]);
  });

  it("publishing and preview make a small copy that is missing", async () => {
    const image = await upload(1300);
    const small = path.join(folder, "profiles", path.basename(image.url).replace(".webp", "-960.webp"));
    await fs.rm(small);
    await loadPreview(id);
    expect((await sharp(await fs.readFile(small)).metadata()).width).toBe(960);
    await fs.rm(small);
    await publish(request("POST", { seen: "" }), params({ id }));
    expect(await files()).toHaveLength(2);
  });

  it("lets caches keep a profile image for only an hour", async () => {
    const image = await upload(1300);
    const get = (parts: string[]) => serveUpload(request("GET"), { params: Promise.resolve({ path: parts }) });
    expect((await get(["profiles", path.basename(image.url)])).headers.get("cache-control")).toBe("public, max-age=3600");
    await fs.mkdir(path.join(folder, "general"), { recursive: true });
    await fs.writeFile(path.join(folder, "general", "a.webp"), "x");
    expect((await get(["general", "a.webp"])).headers.get("cache-control")).toContain("immutable");
  });

  const replace = async (imageId: string, width: number, height: number) => {
    const png = await sharp({ create: { width, height, channels: 3, background: "#654" } }).png().toBuffer();
    const body = new FormData();
    body.set("file", new File([new Uint8Array(png)], "b.png", { type: "image/png" }));
    return replaceImage(new NextRequest("http://test.local/", { method: "PUT", body }), params({ id, imageId }));
  };
  const has = async (image: { url: string }) => (await files()).includes(path.basename(image.url));

  it("replaces a file with a larger copy, and visitors keep the old one until the next publish", async () => {
    const old = await upload(600, "COMMENTARY");
    await db.artistProfile.update({ where: { id }, data: { published: { images: [{ id: old.id, url: old.url }] }, publishedAt: new Date() } });
    const first = (await (await replace(old.id, 1200, 200)).json()).data;
    expect(first).toMatchObject({ id: old.id, title: "Harbour", right: "COMMENTARY", width: 1200, height: 200 });
    expect([await has(old), await has(first)]).toEqual([true, true]);
    const second = (await (await replace(old.id, 1800, 300)).json()).data;
    expect([await has(old), await has(first), await has(second)]).toEqual([true, false, true]);
    // Taking the picture away takes every file of it away, also the one visitors still saw.
    expect((await removeImage(request("DELETE"), params({ id, imageId: old.id }))).status).toBe(200);
    expect(await files()).toEqual([]);
  });

  it("refuses a file that is not larger or has another shape, and keeps nothing of it", async () => {
    const old = await upload(600, "COMMENTARY");
    for (const [width, height] of [[600, 100], [500, 83], [1200, 400]]) expect((await replace(old.id, width, height)).status).toBe(400);
    expect((await replace("missing", 1200, 200)).status).toBe(404);
    expect(await files()).toEqual([path.basename(old.url)]);
    expect(await db.profileImage.findUnique({ where: { id: old.id } })).toMatchObject({ url: old.url, width: 600 });
  });

  it("keeps a large file and a small copy of a commentary image too", async () => {
    await upload(1300, "COMMENTARY");
    expect(await files()).toHaveLength(2);
  });
});

describe("publishing", () => {
  /** A complete profile in review, with a birth and a nationality that pass their rules. */
  const ready = async (more: object = {}) => {
    const profile = await db.artistProfile.create({
      data: { name: "Test Painter", slug: "test-painter", kind: "HISTORICAL", state: "IN_REVIEW", ...more },
    });
    const source = await db.profileSource.create({
      data: { profileId: profile.id, level: "OFFICIAL", title: "Museum record", url: "https://example.org/record", readAt: new Date() },
    });
    const evidence = { create: { sourceId: source.id, quote: "born 1775", originalRecord: true } };
    for (const [kind, value] of [["BIRTH", { date: "1775-04-23" }], ["NATIONALITY", { text: "English" }]] as const) {
      await db.profileFact.create({ data: { profileId: profile.id, kind, value, status: "APPROVED", evidence } });
    }
    await db.artistProfile.update({
      where: { id: profile.id },
      data: { summary: `A painter.[source:${source.id}]`, biography: [{ heading: "Life", text: `Born early.[source:${source.id}]` }] },
    });
    return profile.id;
  };
  const seen = async (id: string) => (await db.artistProfile.findUniqueOrThrow({ where: { id } })).updatedAt.toISOString();
  const send = async (id: string, at?: string) => publish(request("POST", { seen: at ?? (await seen(id)) }), params({ id }));
  const undo = (id: string, reason: unknown = "The artist asked") => takeDown(request("DELETE", { reason }), params({ id }));
  const copyOf = async (id: string) => (await db.artistProfile.findUniqueOrThrow({ where: { id } })).published as { summary: string } | null;
  const edit = (id: string, body: object) => change(request("PATCH", body), params({ id }));

  it("needs a review first", async () => {
    const id = await ready({ state: "DRAFT" });
    expect((await send(id)).status).toBe(409);
    expect(await copyOf(id)).toBeNull();
  });

  it.each(["USER", "EDITOR"] as const)("is refused for %s", async (role) => {
    const id = await ready();
    await signInAs(role);
    expect((await send(id)).status).toBe(403);
    expect((await undo(id)).status).toBe(403);
  });

  it("is refused after someone else's change", async () => {
    const id = await ready();
    const opened = await seen(id);
    await edit(id, { summary: "Different words." });
    expect((await send(id, opened)).status).toBe(409);
    expect((await publish(request("POST", {}), params({ id }))).status).toBe(409);
  });

  it("gives what is missing as reasons", async () => {
    const id = await ready();
    await db.artistProfile.update({ where: { id }, data: { biography: [] } });
    const response = await send(id);
    expect(response.status).toBe(409);
    expect((await response.json()).reasons).toEqual(["Write at least one biography section."]);
    expect((await (await read(request("GET"), params({ id }))).json()).data).toMatchObject({ live: false, problems: ["Write at least one biography section."] });
  });

  it("creates the artist for a new name", async () => {
    const id = await ready();
    expect((await send(id)).status).toBe(200);
    const profile = await db.artistProfile.findUniqueOrThrow({ where: { id }, include: { artist: true, changes: true } });
    expect(profile).toMatchObject({ state: "PUBLISHED", published: { version: 1, summary: "A painter.[source:1]" } });
    expect(profile.firstPublishedAt).toEqual(profile.publishedAt);
    expect(profile.artist).toMatchObject({
      name: "Test Painter", slug: "test-painter", nationality: "English", birthYear: 1775, deathYear: null, bio: "A painter.\n\nBorn early.",
    });
    expect(profile.changes.map((item) => item.action)).toContain("publish");
    expect(syncArtist).toHaveBeenCalledWith(profile.artistId);
  });

  it("refuses an address another artist has taken and leaves that artist alone", async () => {
    const id = await ready();
    const other = await db.artist.create({ data: { name: "Someone Else", slug: "test-painter", bio: "Mine" } });
    expect((await send(id)).status).toBe(409);
    expect(await db.artist.findUnique({ where: { id: other.id } })).toEqual(other);
    expect(await copyOf(id)).toBeNull();
  });

  it("keeps the live copy when staff edit, and returns the profile to draft", async () => {
    const id = await ready();
    await send(id);
    expect((await edit(id, { summary: "New words." })).status).toBe(200);
    expect(await db.artistProfile.findUnique({ where: { id } })).toMatchObject({ state: "DRAFT", published: { summary: "A painter.[source:1]" } });
    expect((await send(id)).status).toBe(409);
    expect((await edit(id, { state: "IN_REVIEW" })).status).toBe(200);
    expect((await send(id)).status).toBe(200);
    expect(await copyOf(id)).toMatchObject({ summary: "New words." });
  });

  it("can send an unchanged published profile back to review", async () => {
    const id = await ready();
    await send(id);
    await edit(id, { state: "IN_REVIEW" });
    expect((await db.artistProfile.findUnique({ where: { id } }))?.state).toBe("IN_REVIEW");
  });

  it("deletes a replaced file once the page is published or taken down", async () => {
    const store = async (name: string) => {
      await fs.mkdir(path.join(folder, "profiles"), { recursive: true });
      await fs.writeFile(path.join(folder, "profiles", name), "x");
    };
    const id = await ready();
    const image = await db.profileImage.create({
      data: { profileId: id, role: "PAINTING", right: "PUBLIC_DOMAIN", url: "/uploads/profiles/one.webp", width: 600, height: 400, title: "Harbour", credit: "Museum" },
    });
    const change = async (name: string) => {
      await store(name);
      await db.profileImage.update({ where: { id: image.id }, data: { url: `/uploads/profiles/${name}` } });
    };
    const left = async () => (await files()).filter((name) => /^(one|two|three)/.test(name)).sort();
    await store("one.webp");
    expect((await send(id)).status).toBe(200);
    await change("two.webp");
    expect(await left()).toEqual(["one.webp", "two.webp"]);
    await db.artistProfile.update({ where: { id }, data: { state: "IN_REVIEW" } });
    expect((await send(id)).status).toBe(200);
    expect(await left()).toEqual(["two.webp"]);
    await change("three.webp");
    expect((await undo(id)).status).toBe(200);
    expect(await left()).toEqual(["three.webp"]);
  });

  it.each([["COMMENTARY", null], ["PUBLIC_DOMAIN", "/uploads/profiles/face.webp"]] as const)("a %s portrait gives the lists the picture %s", async (right, listed) => {
    const id = await ready();
    await db.profileImage.create({ data: { profileId: id, role: "PORTRAIT", right, url: "/uploads/profiles/face.webp", width: 250, height: 250, title: "Face", credit: "c", sourceUrl: "https://example.org/" } });
    expect((await send(id)).status).toBe(200);
    expect((await db.artist.findFirstOrThrow()).image).toBe(listed);
    expect(await copyOf(id)).toMatchObject({ images: [{ title: "Face", right }] });
  });

  it("keeps the first date and the first earlier values, and restores them on take down", async () => {
    const before = { name: "Old Name", bio: "Old text", nationality: null, birthYear: 1700, deathYear: 1750, website: null, image: "/old.webp", socialLinks: null };
    const artist = await db.artist.create({ data: { ...before, socialLinks: undefined, slug: "test-painter" } });
    const id = await ready({ artistId: artist.id });
    await send(id);
    const first = await db.artistProfile.findUniqueOrThrow({ where: { id } });
    await edit(id, { state: "IN_REVIEW" });
    await send(id);
    const second = await db.artistProfile.findUniqueOrThrow({ where: { id } });
    expect(second.firstPublishedAt).toEqual(first.firstPublishedAt);
    expect(second.publishedAt!.getTime()).toBeGreaterThan(first.publishedAt!.getTime());
    expect(await db.artist.findUnique({ where: { id: artist.id } })).toMatchObject({ name: "Test Painter", birthYear: 1775, deathYear: null, image: "/old.webp" });

    expect((await undo(id)).status).toBe(200);
    expect(await db.artist.findUnique({ where: { id: artist.id } })).toMatchObject(before);
    expect(await db.artistProfile.findUnique({ where: { id } })).toMatchObject({ state: "DRAFT", published: null, publishedAt: null, artistBefore: null });
  });

  it("takes down with a reason, and removes an artist that publishing created", async () => {
    const id = await ready();
    expect((await undo(id)).status).toBe(409);
    await send(id);
    const { artistId } = await db.artistProfile.findUniqueOrThrow({ where: { id } });
    expect((await undo(id, " ")).status).toBe(400);
    expect((await undo(id)).status).toBe(200);
    expect(await db.artist.count()).toBe(0);
    expect(removeArtist).toHaveBeenCalledWith(artistId);
    await edit(id, { state: "IN_REVIEW" });
    expect((await send(id)).status).toBe(200);
  });

  it("keeps only the name of a created artist that now has paintings", async () => {
    const id = await ready();
    await send(id);
    const { artistId } = await db.artistProfile.findUniqueOrThrow({ where: { id } });
    await db.painting.create({ data: { title: "Harbour", slug: "harbour", artistId: artistId! } });
    await undo(id);
    expect(await db.artist.findUnique({ where: { id: artistId! } })).toMatchObject({ name: "Test Painter", bio: null, birthYear: null, nationality: null });
    expect(await db.painting.count()).toBe(1);
  });

  it("cannot delete a live profile, even after an edit", async () => {
    const id = await ready();
    await send(id);
    await edit(id, { summary: "New words." });
    expect((await removeProfile(request("DELETE"), params({ id }))).status).toBe(409);
    await undo(id);
    expect((await removeProfile(request("DELETE"), params({ id }))).status).toBe(200);
  });

  it("stays published when search is down", async () => {
    const id = await ready();
    vi.mocked(syncArtist).mockRejectedValueOnce(new Error("down"));
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    expect((await send(id)).status).toBe(200);
    expect(await copyOf(id)).not.toBeNull();
    log.mockRestore();
  });
});

describe("the live page", () => {
  const picture = (more: object = {}) => ({
    role: "PAINTING" as const, right: "PUBLIC_DOMAIN" as const, url: "/uploads/profiles/a.webp", width: 800, height: 600, title: "A", credit: "Museum", ...more,
  });
  const live = async () => {
    const artist = await db.artist.create({ data: { name: "P", slug: "p", image: "/uploads/profiles/portrait.webp" } });
    const profile = await db.artistProfile.create({
      data: { name: "P", slug: "p", kind: "LIVING", artistId: artist.id, state: "PUBLISHED", publishedAt: new Date("2026-03-04T00:00:00Z"), firstPublishedAt: new Date() },
    });
    for (const [title, url] of [["Kept", "k"], ["Hidden", "h"], ["Deleted", "d"], ["Portrait", "portrait"]]) {
      await db.profileImage.create({ data: { ...picture({ title, url: `/uploads/profiles/${url}.webp` }), role: title === "Portrait" ? "PORTRAIT" : "PAINTING", profileId: profile.id } });
    }
    const full = await db.$transaction((tx) => loadFull(tx, profile.id));
    await db.artistProfile.update({ where: { id: profile.id }, data: { published: buildPublished(full) } });
    return { artist, id: profile.id, images: full.images };
  };
  const titles = async () => (await loadPublished("p"))?.profile.images.map((image) => image.title);

  it("loses a hidden or deleted image at once", async () => {
    const { id, images } = await live();
    expect(await titles()).toEqual(["Kept", "Hidden", "Deleted", "Portrait"]);
    const named = (title: string) => images.find((image) => image.title === title)!.id;
    await db.profileImage.update({ where: { id: named("Hidden") }, data: { hiddenAt: new Date() } });
    await removeImage(request("DELETE"), params({ id, imageId: named("Deleted") }));
    expect(await titles()).toEqual(["Kept", "Portrait"]);
    await removeImage(request("DELETE"), params({ id, imageId: named("Portrait") }));
    expect((await db.artist.findFirst())?.image).toBeNull();
  });

  it("is empty for a draft, an unknown address and an artist without a profile", async () => {
    const artist = await db.artist.create({ data: { name: "D", slug: "d" } });
    await db.artist.create({ data: { name: "E", slug: "e" } });
    await db.artistProfile.create({ data: { name: "D", slug: "d", kind: "LIVING", artistId: artist.id } });
    for (const slug of ["d", "e", "missing"]) expect(await loadPublished(slug)).toBeNull();
  });

  it("can be claimed only while a living artist has no owner", async () => {
    const { artist } = await live();
    expect((await loadPublished("p"))?.claimable).toBe(true);
    const user = await signInAs("USER");
    await db.artist.update({ where: { id: artist.id }, data: { connectedUserId: user.id } });
    expect((await loadPublished("p"))?.claimable).toBe(false);
  });

  it("gives the sitemap its publish date and no language copies", async () => {
    await live();
    await db.artist.create({ data: { name: "E", slug: "e" } });
    const pages = await sitemap();
    const page = pages.find((item) => item.url.endsWith("/artists/p"));
    expect(page).toMatchObject({ lastModified: new Date("2026-03-04T00:00:00Z") });
    expect(page).not.toHaveProperty("alternates");
    expect(pages.find((item) => item.url.endsWith("/artists/e"))).toBeDefined();
    expect(pages.some((item) => item.alternates)).toBe(false);
  });
});

describe("reports and removal requests", () => {
  let id: string;
  let imageId: string;
  let artistId: string;
  let visitor = 0;
  beforeEach(async () => {
    visitor += 1;
    const artist = await db.artist.create({ data: { name: "P", slug: "p", bio: "Published words" } });
    artistId = artist.id;
    id = (await db.artistProfile.create({
      data: { name: "P", slug: "p", kind: "LIVING", artistId, state: "PUBLISHED", publishedAt: new Date(), published: { version: 1, images: [] } },
    })).id;
    imageId = (await addPicture("COMMENTARY")).id;
  });
  const addPicture = (right: "COMMENTARY" | "PUBLIC_DOMAIN", profileId = id) =>
    db.profileImage.create({ data: { profileId, role: "PAINTING", right, url: "/uploads/profiles/a.webp", width: 600, height: 400, title: "Harbour", credit: "© P" } });
  const report = (body: object, from = `visitor-${visitor}`) => {
    signOut();
    return sendReport(request("POST", { slug: "p", kind: "MISTAKE", message: "The birth year is wrong.", ...body }, { "x-forwarded-for": from }));
  };
  const askRemoval = (image = imageId, from?: string) => report({ kind: "REMOVE_IMAGE", imageId: image, email: "artist@example.org" }, from);
  const answer = async (action: string) => {
    await signInAs("APPROVER");
    const found = await db.profileReport.findFirstOrThrow({ where: { status: "OPEN" } });
    return answerReport(request("PATCH", { action }), params({ id: found.id }));
  };
  const picture = () => db.profileImage.findUnique({ where: { id: imageId } });

  it("saves a mistake for staff", async () => {
    expect((await report({ name: "Jo", email: "" })).status).toBe(201);
    await signInAs("APPROVER");
    const { data } = await (await listReports()).json();
    expect(data).toEqual([expect.objectContaining({ kind: "MISTAKE", message: "The birth year is wrong.", name: "Jo", profile: { id, name: "P" } })]);
    expect((await answer("close")).status).toBe(200);
    expect(await db.profileReport.findFirst()).toMatchObject({ status: "CLOSED", handledAt: expect.any(Date), handledById: expect.any(String) });
  });

  it("hides an image at once and leaves the profile state as it was", async () => {
    const before = await db.artistProfile.findUniqueOrThrow({ where: { id } });
    expect((await askRemoval()).status).toBe(201);
    expect((await picture())?.hiddenAt).toBeInstanceOf(Date);
    expect(await db.artistProfile.findUnique({ where: { id } })).toEqual(before);
  });

  it("keeps an image visible after staff kept it", async () => {
    await askRemoval();
    expect((await answer("keep")).status).toBe(200);
    expect(await picture()).toMatchObject({ hiddenAt: null, keptAt: expect.any(Date) });
    expect((await askRemoval()).status).toBe(201);
    expect((await picture())?.hiddenAt).toBeNull();
    expect(await db.profileReport.count({ where: { status: "OPEN" } })).toBe(1);
  });

  it("removes an image, and closes every request about it", async () => {
    await askRemoval();
    await askRemoval();
    expect((await answer("remove")).status).toBe(200);
    expect(await picture()).toBeNull();
    expect(await db.profileReport.count({ where: { status: "OPEN" } })).toBe(0);
  });

  it("a removal request cannot be closed without a decision", async () => {
    await askRemoval();
    expect((await answer("close")).status).toBe(400);
    expect((await answer("explode")).status).toBe(400);
  });

  it("lets nobody hide a free image or an image from another profile", async () => {
    expect((await askRemoval((await addPicture("PUBLIC_DOMAIN")).id)).status).toBe(400);
    const other = await db.artistProfile.create({ data: { name: "O", slug: "o", kind: "LIVING" } });
    expect((await askRemoval((await addPicture("COMMENTARY", other.id)).id)).status).toBe(404);
    expect(await db.profileImage.count({ where: { hiddenAt: { not: null } } })).toBe(0);
  });

  it.each([
    [{ message: "short" }], [{ message: "x".repeat(2001) }], [{ kind: "OTHER" }], [{ email: "not an address" }],
    [{ kind: "REMOVE_IMAGE", imageId: "x" }], [{ message: 5 }],
  ])("refuses %o", async (body) => expect((await report(body)).status).toBe(400));

  it("answers 404 for a profile that is not public", async () => {
    await db.artistProfile.create({ data: { name: "D", slug: "d", kind: "LIVING" } });
    for (const slug of ["d", "missing"]) expect((await report({ slug })).status).toBe(404);
  });

  it("limits one visitor to five reports an hour", async () => {
    const answers = [];
    for (let i = 0; i < 6; i++) answers.push((await report({})).status);
    expect(answers).toEqual([201, 201, 201, 201, 201, 429]);
    expect((await report({}, "someone-else")).status).toBe(201);
  });

  it("lets one visitor remove all eight commentary images", async () => {
    const ids = [imageId];
    while (ids.length < 8) ids.push((await addPicture("COMMENTARY")).id);
    for (const image of ids) expect((await askRemoval(image)).status).toBe(201);
    expect(await db.profileImage.count({ where: { hiddenAt: null } })).toBe(0);
  });

  it("keeps at most five open requests about one image", async () => {
    for (let i = 0; i < 7; i++) expect((await askRemoval(imageId, `person-${i}`)).status).toBe(201);
    expect(await db.profileReport.count()).toBe(5);
  });

  it("refuses the 21st open mistake, but still hides an image", async () => {
    await db.profileReport.createMany({ data: Array.from({ length: 20 }, () => ({ profileId: id, kind: "MISTAKE" as const, message: "Something is wrong" })) });
    expect((await report({})).status).toBe(429);
    expect((await askRemoval()).status).toBe(201);
    expect((await picture())?.hiddenAt).toBeInstanceOf(Date);
  });

  it.each(["USER", "EDITOR"] as const)("%s cannot read or answer reports", async (role) => {
    await report({});
    await signInAs(role);
    expect((await listReports()).status).toBe(403);
    const { id: reportId } = await db.profileReport.findFirstOrThrow();
    expect((await answerReport(request("PATCH", { action: "close" }), params({ id: reportId }))).status).toBe(403);
  });

  describe("a published artist", () => {
    const proposal = (entityId = artistId) => proposeEdit(request("POST", { entityType: "ARTIST", entityId, edits: [{ field: "bio", oldValue: null, newValue: "Changed" }] }));
    const bio = async () => (await db.artist.findUnique({ where: { id: artistId } }))?.bio;

    it.each(["EDITOR", "APPROVER"] as const)("cannot be changed by %s on the old edit screen", async (role) => {
      await signInAs(role);
      expect((await proposal()).status).toBe(409);
      expect(await db.editHistory.count()).toBe(0);
      expect(await bio()).toBe("Published words");
    });

    it("refuses an older pending change, which stays pending", async () => {
      const user = await signInAs("APPROVER");
      const edit = await db.editHistory.create({ data: { entityType: "ARTIST", entityId: artistId, field: "bio", newValue: "Changed", status: "PENDING", userId: user.id } });
      expect((await reviewEdit(request("PATCH", { editId: edit.id, action: "APPROVED" }))).status).toBe(409);
      expect((await db.editHistory.findFirst())?.status).toBe("PENDING");
      expect(await bio()).toBe("Published words");
      expect((await reviewEdit(request("PATCH", { editId: edit.id, action: "REJECTED" }))).status).toBe(200);
    });

    it("cannot be changed or deleted through the API", async () => {
      const key = `wk_${"a".repeat(40)}`;
      const user = await signInAs("SUPER_ADMIN");
      await db.apiKey.create({ data: { name: "t", keyHash: await bcrypt.hash(key, 4), keyPrefix: key.slice(0, 11), permissions: ["write", "delete"], userId: user.id } });
      const headers = { authorization: `Bearer ${key}` };
      expect((await patchArtist(request("PATCH", { bio: "Changed" }, headers), params({ id: artistId }))).status).toBe(409);
      expect((await deleteArtist(request("DELETE", undefined, headers), params({ id: artistId }))).status).toBe(409);
      expect(await bio()).toBe("Published words");
    });

    it("can be edited as before when it has no public profile", async () => {
      await db.artistProfile.update({ where: { id }, data: { published: Prisma.DbNull } });
      await signInAs("APPROVER");
      expect((await proposal()).status).toBe(201);
      expect(await bio()).toBe("Changed");
    });
  });
});
