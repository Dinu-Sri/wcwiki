import { randomUUID } from "crypto";
import fs from "fs/promises";
import os from "os";
import path from "path";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import { generateMetadata } from "@/app/[locale]/artists/[slug]/page";
import { GET as card } from "@/app/api/artists/[slug]/card/route";
import { GET as pdf } from "@/app/api/artists/[slug]/pdf/route";
import { db } from "@/lib/db";
import { loadPublished } from "@/lib/profiles/load";
import type { PublishedImage } from "@/lib/profiles/published";
import { cardLines, pageVersion, pictureFor, shareTitle } from "@/lib/profiles/share";
import { kept } from "@/lib/profiles/share-files";
import { createUser, params, request } from "./helpers";

vi.mock("@/components/artist-profile/fonts", () => ({ display: { variable: "font" } }));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));

let folder: string;
beforeAll(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), "share-"));
  vi.stubEnv("UPLOAD_DIR", folder);
  vi.stubEnv("SHARE_DIR", path.join(folder, "made"));
  await fs.mkdir(path.join(folder, "profiles"));
});
afterAll(() => fs.rm(folder, { recursive: true, force: true }));

let slug: string;
let profileId: string;
let artistId: string;
beforeEach(async () => {
  slug = `turner-${randomUUID().slice(0, 8)}`;
  const artist = await db.artist.create({ data: { name: "J.M.W. Turner", slug } });
  artistId = artist.id;
  const profile = await db.artistProfile.create({
    data: { name: artist.name, slug, kind: "HISTORICAL", artistId, state: "PUBLISHED", published: {}, publishedAt: new Date("2026-03-04"), firstPublishedAt: new Date("2026-03-04") },
  });
  profileId = profile.id;
  await publish();
});

/** An image record with its file. The colour shows which one was used. */
async function addImage(more: Partial<PublishedImage> & { artistUserId?: string } = {}, background = "#cc2222"): Promise<PublishedImage> {
  const name = `${randomUUID()}.webp`;
  await sharp({ create: { width: 1600, height: 900, channels: 3, background } }).webp().toFile(path.join(folder, "profiles", name));
  const base = { role: "PAINTING", right: "PUBLIC_DOMAIN", url: `/uploads/profiles/${name}`, width: 1600, height: 900, title: "The Red Rigi", year: 1842, credit: "NGV", cover: false, ...more } as const;
  // The licence is worked out from the right, so the table has no column for it.
  const row = await db.profileImage.create({ data: { ...base, licence: undefined, profileId } as never });
  return { smallUrl: null, sourceUrl: null, licence: null, note: null, ...base, id: row.id } as PublishedImage;
}
const facts = (many = 0) => [
  { id: "n", kind: "NATIONALITY", value: { text: "English" }, result: "CONFIRMED", sources: [1], others: [] },
  { id: "b", kind: "BIRTH", value: { date: "1775-04-23", place: "London" }, result: "DISPUTED", sources: [1], others: [{ value: "1776", sources: [2] }] },
  { id: "d", kind: "DEATH", value: { date: "1851" }, result: "CONFIRMED", sources: [1], others: [] },
  ...Array.from({ length: many }, (_, index) => ({
    id: `e${index}`, kind: "EXHIBITION", value: { title: `Exhibition ${index}`, venue: "Royal Academy", year: 1790 + index }, result: "CONFIRMED", sources: [1], others: [],
  })),
];
const publish = (more: object = {}) =>
  db.artistProfile.update({
    where: { id: profileId },
    data: {
      published: {
        version: 1, name: "J.M.W. Turner", kind: "HISTORICAL", summary: "An English painter.[source:1]", questions: [], facts: facts(), images: [],
        biography: [{ heading: "Early life", text: "Born in Covent Garden.[source:1]\n\nHe drew early.[source:2]" }],
        sources: [
          { title: "Tate", url: "https://www.tate.org.uk/turner", publisher: "Tate", author: null, isbn: null, archivedUrl: null, publishedOn: null, readAt: "2026-01-02T00:00:00.000Z" },
          { title: "A Book", url: null, isbn: "123", publisher: null, author: null, archivedUrl: null, publishedOn: null, readAt: "2026-01-02T00:00:00.000Z" },
        ],
        ...more,
      } as never,
    },
  });
const page = async () => (await loadPublished(slug))!;
const at = () => params({ slug });
const makeLiving = () => publish({ kind: "LIVING", facts: facts().slice(0, 1) });
async function giveOwner(proof: "WEBSITE_CODE" | "REPRESENTATIVE" = "WEBSITE_CODE") {
  const owner = await createUser();
  await db.artist.update({ where: { id: artistId }, data: { connectedUserId: owner.id } });
  await db.artistClaim.create({ data: { artistId, userId: owner.id, status: "APPROVED", proof } });
  return owner.id;
}

describe("the picture on a card", () => {
  it("is the cover, or else the first free painting", async () => {
    const [first, cover] = [await addImage(), await addImage({ cover: true })];
    await publish({ images: [first, cover] });
    expect(pictureFor(await page())?.id).toBe(cover.id);
    await publish({ images: [first] });
    expect(pictureFor(await page())?.id).toBe(first.id);
  });

  it.each([["COMMENTARY"], ["PERMITTED"]] as const)("is never a %s image, nor a portrait", async (right) => {
    await publish({ images: [await addImage({ right }), await addImage({ role: "PORTRAIT" })] });
    expect(pictureFor(await page())).toBeNull();
  });

  it("goes when the image is hidden, and the address of the card changes", async () => {
    const image = await addImage();
    await publish({ images: [image] });
    const before = pageVersion(await page());
    expect(pageVersion(await page())).toBe(before);
    await db.profileImage.update({ where: { id: image.id }, data: { hiddenAt: new Date() } });
    expect(pictureFor(await page())).toBeNull();
    expect(pageVersion(await page())).not.toBe(before);
  });

  it("waits for the artist on a living artist's page", async () => {
    await addImage({ right: "OPEN_LICENCE" }).then(async (image) => publish({ kind: "LIVING", facts: [], images: [image] }));
    expect(pictureFor(await page())).toBeNull();
    const own = await addImage({ right: "ARTIST_PROVIDED", artistUserId: await giveOwner(), cover: true });
    expect(pictureFor(await page())?.id).toBe(own.id);
  });
});

describe("the words", () => {
  it("name only what the page has", async () => {
    expect(shareTitle(await page())).toBe("J.M.W. Turner: biography, timeline and sources");
    expect(cardLines(await page())).toEqual({ line: "English painter, 1775 to 1851", foot: "Biography, timeline and sources" });
    await publish({ facts: facts(2), images: [await addImage()] });
    expect(shareTitle(await page())).toBe("J.M.W. Turner: biography, paintings, exhibitions, timeline and sources");
  });

  it("say who keeps the page, and never call a representative the artist", async () => {
    await makeLiving();
    await giveOwner();
    expect(shareTitle(await page())).toBe("J.M.W. Turner, verified by the artist");
    expect(cardLines(await page())).toEqual({ line: "English painter", foot: "Verified by the artist" });
    await db.artistClaim.updateMany({ data: { proof: "REPRESENTATIVE" } });
    expect(cardLines(await page()).foot).toBe("Kept by the artist's representative");
    expect(shareTitle(await page())).not.toContain("verified");
  });
});

describe("the card file", () => {
  const colourAtRight = async (data: Buffer) => [...(await sharp(data).extract({ left: 1000, top: 300, width: 1, height: 1 }).raw().toBuffer())];

  it("is a small JPEG of 1200 by 630 with the painting", async () => {
    await publish({ images: [await addImage()] });
    const answer = await card(request("GET"), at());
    expect([answer.status, answer.headers.get("content-type")]).toEqual([200, "image/jpeg"]);
    const data = Buffer.from(await answer.arrayBuffer());
    expect(await sharp(data).metadata()).toMatchObject({ width: 1200, height: 630 });
    expect(data.length).toBeLessThan(300_000);
    const [red, green] = await colourAtRight(data);
    expect(red - green).toBeGreaterThan(100);
  });

  it("still works when the image file is missing, or the name is very long", async () => {
    const image = await addImage();
    await fs.rm(path.join(folder, image.url.replace("/uploads/", "")));
    await publish({ images: [image], name: "Wolfeschlegelsteinhausenbergerdorff ".repeat(5).trim() });
    const answer = await card(request("GET"), at());
    expect(answer.status).toBe(200);
  });

  it("is only for published pages", async () => {
    await db.artistProfile.update({ where: { id: profileId }, data: { publishedAt: null } });
    expect((await card(request("GET"), at())).status).toBe(404);
    expect((await pdf(request("GET"), at())).status).toBe(404);
  });

  it("is what link previews are given", async () => {
    const data = await generateMetadata({ params: Promise.resolve({ locale: "en", slug }) });
    const address = `https://wcwiki.org/api/artists/${slug}/card?v=${pageVersion(await page())}`;
    expect(data.openGraph).toMatchObject({ title: shareTitle(await page()), images: [{ url: address, width: 1200, height: 630 }] });
    expect(data.twitter).toMatchObject({ card: "summary_large_image", images: [address] });
  });
});

describe("the PDF", () => {
  const read = async () => {
    const answer = await pdf(request("GET"), at());
    const text = Buffer.from(await answer.arrayBuffer()).toString("latin1");
    return { answer, text, pages: text.match(/\/Type \/Page\b/g)?.length, images: text.match(/\/Subtype \/Image\b/g)?.length ?? 0 };
  };

  it("downloads with the artist's name, links to the page and its sources", async () => {
    const { answer, text, pages } = await read();
    expect(answer.headers.get("content-type")).toBe("application/pdf");
    expect(answer.headers.get("content-disposition")).toBe(`attachment; filename="${slug}.pdf"`);
    expect(answer.headers.get("x-robots-tag")).toBe("noindex");
    expect(text.startsWith("%PDF-")).toBe(true);
    expect(text).toContain(`https://wcwiki.org/artists/${slug}`);
    expect(text).toContain("https://www.tate.org.uk/turner");
    expect(pages).toBeLessThanOrEqual(2);
  });

  it("leaves out commentary and permitted images", async () => {
    await publish({ images: [await addImage(), await addImage({ role: "PORTRAIT", right: "OPEN_LICENCE", licence: "CC BY 4.0" })] });
    expect((await read()).images).toBe(2);
    await publish({ images: [await addImage({ right: "COMMENTARY" }), await addImage({ role: "PORTRAIT", right: "PERMITTED" })] });
    expect((await read()).images).toBe(0);
  });

  it("goes over several pages without failing on long words, long lists or other alphabets", async () => {
    const long = `${"Watercolour ".repeat(400)}${"x".repeat(900)} Жуковский 中文 🎨.[source:1]`;
    await publish({ name: "Żbukvic Иван", facts: facts(120), biography: [{ heading: "Life", text: long }, { heading: "Later", text: long }], images: [await addImage(), await addImage({ width: 300, height: 2000 })] });
    const { pages } = await read();
    expect(pages).toBeGreaterThan(4);
    expect(pages).toBeLessThan(20);
  }, 30_000);
});

describe("made files", () => {
  it("are built once for one version, also when many ask at the same time, and replaced by the next", async () => {
    const build = vi.fn(async () => Buffer.from("one"));
    const all = await Promise.all(Array.from({ length: 5 }, () => kept("a", "v1", "pdf", build)));
    expect(all.every((data) => data.toString() === "one")).toBe(true);
    expect((await kept("a", "v1", "pdf", build)).toString()).toBe("one");
    expect(build).toHaveBeenCalledTimes(1);
    await kept("a", "v2", "pdf", async () => Buffer.from("two"));
    const names = (await fs.readdir(path.join(folder, "made"))).filter((name) => name.startsWith("a."));
    expect(names).toEqual(["a.v2.pdf"]);
  });

  it("are built one at a time, and a failure does not stop the next", async () => {
    let running = 0;
    let most = 0;
    const work = async () => {
      most = Math.max(most, ++running);
      await new Promise((done) => setTimeout(done, 20));
      running -= 1;
      return Buffer.from("x");
    };
    const failing = kept("b", "1", "pdf", async () => { throw new Error("no"); });
    await expect(failing).rejects.toThrow("no");
    await Promise.all(["c", "d", "e"].map((name) => kept(name, "1", "pdf", work)));
    expect(most).toBe(1);
  });
});
