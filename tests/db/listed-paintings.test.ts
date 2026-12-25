import { randomUUID } from "crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ArtistPaintingsPage from "@/app/[locale]/artists/[slug]/paintings/page";
import PaintingsPage from "@/app/[locale]/paintings/page";
import sitemap from "@/app/sitemap";
import { ProfilePaintings } from "@/components/artist-profile/ProfilePaintings";
import { db } from "@/lib/db";
import { listedPaintings } from "@/lib/profiles/listed";
import { loadPublished } from "@/lib/profiles/load";

vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));

let slug: string;
let profileId: string;
beforeEach(async () => {
  slug = `painter-${randomUUID().slice(0, 8)}`;
  const artist = await db.artist.create({ data: { name: "Listed Painter", slug } });
  const when = new Date("2026-03-04");
  profileId = (await db.artistProfile.create({
    data: { name: artist.name, slug, kind: "HISTORICAL", artistId: artist.id, state: "PUBLISHED", published: {}, publishedAt: when, firstPublishedAt: when },
  })).id;
});

async function add(title: string, more: object = {}) {
  const base = { role: "PAINTING", right: "PUBLIC_DOMAIN", url: `/uploads/profiles/${randomUUID()}.webp`, width: 1600, height: 900, title, year: 1843, credit: "Museum", ...more };
  const row = await db.profileImage.create({ data: { ...base, profileId } as never });
  return { smallUrl: null, sourceUrl: null, licence: null, note: null, cover: false, ...base, id: row.id };
}
const publish = (images: object[], more: object = {}) => db.artistProfile.update({
  where: { id: profileId },
  data: { published: { version: 1, name: "Listed Painter", kind: "HISTORICAL", summary: "", biography: [], questions: [], facts: [], sources: [], images } as never, ...more },
});
const mine = async () => (await listedPaintings()).filter((item) => item.href.includes(slug)).map((item) => item.title);

describe("paintings of artist pages in the painting list", () => {
  it("lists free and credited paintings, but not those the artist gave or permitted for their page", async () => {
    await publish([
      await add("Open lake"), await add("Licensed lake", { right: "OPEN_LICENCE", rightNote: "CC BY 4.0" }), await add("Discussed lake", { right: "COMMENTARY" }),
      await add("Permitted lake", { right: "PERMITTED" }), await add("Given lake", { right: "ARTIST_PROVIDED" }), await add("Face", { role: "PORTRAIT" }),
    ]);
    expect((await mine()).sort()).toEqual(["Discussed lake", "Licensed lake", "Open lake"]);
  });

  it("shows a credited painting with its copyright line, and gives search engines its name but not its image", async () => {
    const lake = await add("Discussed lake", { right: "COMMENTARY", credit: "© Living Painter" });
    await publish([lake]);
    const html = renderToStaticMarkup(await PaintingsPage({ params: Promise.resolve({ locale: "en" }) }));
    const data = [...html.matchAll(/<script[^>]*>([^]*?)<\/script>/g)].map((match) => match[1]).join();
    expect(html.replace(/<script[^]*?<\/script>/g, "")).toContain(lake.url);
    expect(html).toContain("© Living Painter");
    expect(data).toContain("Discussed lake");
    expect(data).not.toContain(lake.url);
    const artistPage = renderToStaticMarkup(createElement(ProfilePaintings, { page: (await loadPublished(slug))! }));
    expect(artistPage).toContain(`id="painting-${lake.id}"`);
  });

  it("gives the artist a page with all of them, for visitors, search engines and the sitemap", async () => {
    const [open, lake] = [await add("Open lake"), await add("Discussed lake", { right: "COMMENTARY", credit: "© Living Painter" })];
    await publish([open, lake]);
    const artist = await db.artist.findUniqueOrThrow({ where: { slug } });
    await db.painting.create({ data: { title: "Older lake", slug: `older-${slug}`, artistId: artist.id, images: ["/uploads/older.webp"] } });
    const show = async (name: string) => renderToStaticMarkup(await ArtistPaintingsPage({ params: Promise.resolve({ locale: "en", slug: name }) }));
    const html = await show(slug);
    const data = [...html.matchAll(/<script[^>]*>([^]*?)<\/script>/g)].map((match) => match[1]).join();
    for (const text of ["3 paintings", open.url, lake.url, "/uploads/older.webp", "© Living Painter"]) expect(html).toContain(text);
    expect(data).toContain(open.url);
    expect(data).not.toContain(lake.url);

    const pages = await sitemap();
    const at = (end: string) => pages.find((page) => page.url.endsWith(end));
    expect(at(`/artists/${slug}/paintings`)).toBeDefined();
    expect(at(`/artists/${slug}`)?.images).toEqual([`https://wcwiki.org${open.url}`]);
    expect(at(`/paintings/older-${slug}`)?.images).toEqual(["https://wcwiki.org/uploads/older.webp"]);

    const empty = await db.artist.create({ data: { name: "Empty", slug: `empty-${slug}` } });
    await expect(show(empty.slug)).rejects.toThrow();
    expect((await sitemap()).some((page) => page.url.endsWith(`/${empty.slug}/paintings`))).toBe(false);
  });

  it("drops credited paintings once the artist shows their own, as their page does", async () => {
    await publish([await add("Open lake"), await add("Discussed lake", { right: "COMMENTARY" })]);
    const user = await db.user.create({ data: { email: `${slug}@example.org`, name: "P" } });
    await add("Own lake", { right: "ARTIST_PROVIDED", artistUserId: user.id });
    expect(await mine()).toEqual(["Open lake", "Discussed lake"]);
    await db.artist.update({ where: { slug }, data: { connectedUserId: user.id } });
    expect(await mine()).toEqual(["Open lake"]);
  });

  it("drops a painting at once when it is hidden or the page is taken down", async () => {
    const [first, second] = [await add("First lake"), await add("Second lake")];
    await publish([first, second]);
    await db.profileImage.update({ where: { id: first.id }, data: { hiddenAt: new Date() } });
    expect(await mine()).toEqual(["Second lake"]);
    await db.artistProfile.update({ where: { id: profileId }, data: { publishedAt: null } });
    expect(await mine()).toEqual([]);
  });

  it("does not list a painting before the page is published with it", async () => {
    await add("Draft lake");
    await publish([]);
    expect(await mine()).toEqual([]);
  });

  it("shows them on the page beside the older records, linked to their place on the artist's page", async () => {
    const lake = await add("The Lake");
    await publish([lake]);
    const html = renderToStaticMarkup(await PaintingsPage({ params: Promise.resolve({ locale: "en" }) }));
    const href = `/artists/${slug}#painting-${lake.id}`;
    expect(html).toContain(`href="${href}"`);
    expect(html).toContain(lake.url);
    const artistPage = renderToStaticMarkup(createElement(ProfilePaintings, { page: (await loadPublished(slug))! }));
    expect(artistPage).toContain(`id="painting-${lake.id}"`);
  });
});
