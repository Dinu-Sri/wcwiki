import { randomUUID } from "crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import PaintingsPage from "@/app/[locale]/paintings/page";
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
  it("lists only free paintings, because the others may be shown on the artist's page alone", async () => {
    await publish([
      await add("Open lake"), await add("Licensed lake", { right: "OPEN_LICENCE", rightNote: "CC BY 4.0" }), await add("Discussed lake", { right: "COMMENTARY" }),
      await add("Permitted lake", { right: "PERMITTED" }), await add("Given lake", { right: "ARTIST_PROVIDED" }), await add("Face", { role: "PORTRAIT" }),
    ]);
    expect((await mine()).sort()).toEqual(["Licensed lake", "Open lake"]);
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
