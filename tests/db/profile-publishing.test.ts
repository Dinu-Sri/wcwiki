import fs from "fs/promises";
import os from "os";
import path from "path";
import { NextRequest } from "next/server";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { POST as create } from "@/app/api/admin/profiles/route";
import { POST as addImage } from "@/app/api/admin/profiles/[id]/images/route";
import { DELETE as removeImage, PATCH as changeImage } from "@/app/api/admin/profiles/[id]/images/[imageId]/route";
import { db } from "@/lib/db";
import { params, request, signInAs } from "./helpers";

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

const files = () => fs.readdir(path.join(folder, "profiles")).catch(() => []);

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

  it("makes no small copy of a commentary image", async () => {
    await upload(1300, "COMMENTARY");
    expect(await files()).toHaveLength(1);
  });
});
