import { randomUUID } from "crypto";
import { createRequire } from "module";
import { NextRequest } from "next/server";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ArtistsPage from "@/app/[locale]/artists/page";
import { GET as search } from "@/app/api/search/route";
import { GET as stats } from "@/app/api/stats/route";
import { GET as llmsFull } from "@/app/llms-full.txt/route";
import { GET as llms } from "@/app/llms.txt/route";
import { ArtistCard } from "@/components/cards/ArtistCard";
import { PaintingCard } from "@/components/cards/PaintingCard";
import { db } from "@/lib/db";

const { indexes, found } = vi.hoisted(() => ({
  found: {} as Record<string, unknown[]>,
  indexes: {} as Record<string, { addDocuments: ReturnType<typeof vi.fn>; deleteDocuments: ReturnType<typeof vi.fn> }>,
}));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));
vi.mock("@/lib/search/client", () => ({
  INDEXES: { ARTISTS: "artists", PAINTINGS: "paintings", ARTICLES: "articles", SUGGESTIONS: "suggestions" },
  meili: {
    index: (name: string) => (indexes[name] ??= {
      addDocuments: vi.fn(), deleteDocuments: vi.fn(),
      search: vi.fn(async () => ({ hits: found[name] ?? [], estimatedTotalHits: found[name]?.length ?? 0 })),
    } as never),
  },
}));

let slug: string, artistId: string, profileId: string;
let face: { id: string; url: string }, lake: { id: string; url: string };

async function add(role: string, title: string) {
  const base = { role, right: "COMMENTARY", url: `/uploads/profiles/${randomUUID()}.webp`, width: 600, height: 400, title, year: 2020, credit: "© Living Painter", note: "A calm lake.[source:1]" };
  const row = await db.profileImage.create({ data: { ...base, profileId } as never });
  return { smallUrl: null, sourceUrl: null, licence: null, cover: false, ...base, id: row.id };
}
beforeEach(async () => {
  for (const name of Object.keys(indexes)) delete indexes[name];
  for (const name of Object.keys(found)) delete found[name];
  slug = `painter-${randomUUID().slice(0, 8)}`;
  artistId = (await db.artist.create({ data: { name: "Living Painter", slug } })).id;
  const when = new Date("2026-03-04");
  profileId = (await db.artistProfile.create({
    data: { name: "Living Painter", slug, kind: "LIVING", artistId, state: "PUBLISHED", published: {}, publishedAt: when, firstPublishedAt: when },
  })).id;
  const images = [await add("PORTRAIT", "The painter"), await add("PAINTING", "Quiet Lake")];
  [face, lake] = images;
  await db.artistProfile.update({
    where: { id: profileId },
    data: { published: { version: 1, name: "Living Painter", kind: "LIVING", summary: "", biography: [], questions: [], facts: [], sources: [], images } as never },
  });
});
const hide = (id: string) => db.profileImage.update({ where: { id }, data: { hiddenAt: new Date() } });
const artistsHtml = async () => renderToStaticMarkup(await ArtistsPage({ params: Promise.resolve({ locale: "en" }) }));
const find = async (category = "all") => (await search(new NextRequest(`http://test.local/api/search?q=lake&category=${category}`))).json();

describe("photos and paintings of artist pages across the site", () => {
  it("shows the photo and the number of paintings in the artist list, until the photo is hidden", async () => {
    const html = await artistsHtml();
    expect(html).toContain(`src="${face.url}"`);
    expect(html.replace(/<!-- -->/g, "")).toContain("1 painting<");
    // A credited photo is not offered to search engines.
    expect(html.match(/<script[^]*?<\/script>/g)!.join()).not.toContain(face.url);
    await hide(face.id);
    expect(await artistsHtml()).not.toContain(face.url);
  });

  it("counts them on the home page and names them for AI readers", async () => {
    expect((await (await stats()).json()).paintings).toBe(1);
    expect(await (await llms()).text()).toContain("1 paintings");
    const text = await (await llmsFull()).text();
    expect(text).toContain("## Paintings (1 total)");
    expect(text).toContain(`Quiet Lake (2020) by Living Painter](https://wcwiki.org/artists/${slug}#painting-${lake.id})`);
  });

  it("puts them in the search index and takes out those no longer shown", async () => {
    const { syncArtist, syncAllPaintings } = await vi.importActual<typeof import("@/lib/search/sync")>("@/lib/search/sync");
    await syncArtist(artistId);
    const expected = { id: lake.id, title: "Quiet Lake", artistId, artistName: "Living Painter", description: "A calm lake.", image: lake.url, href: `/artists/${slug}#painting-${lake.id}` };
    expect(indexes.paintings.addDocuments).toHaveBeenCalledWith([expect.objectContaining(expected)]);
    await syncAllPaintings();
    expect(indexes.paintings.addDocuments).toHaveBeenLastCalledWith([expect.objectContaining(expected)]);
    await hide(lake.id);
    await syncArtist(artistId);
    expect(indexes.paintings.deleteDocuments).toHaveBeenLastCalledWith([lake.id]);
  });

  it("puts the same paintings in the index when the site starts", async () => {
    const { profilePaintings } = createRequire(import.meta.url)("../../scripts/sync-meilisearch.js");
    const documents = await profilePaintings(db);
    expect(documents).toEqual([expect.objectContaining({
      id: lake.id, title: "Quiet Lake", artistId, artistName: "Living Painter", description: "A calm lake.", image: lake.url, href: `/artists/${slug}#painting-${lake.id}`,
    })]);
  });

  it("finds them in search with their photo and credit, and drops a hidden one at once", async () => {
    found.artists = [{ id: artistId, slug, name: "Living Painter", image: null }];
    found.paintings = [{ id: lake.id, artistId, title: "Quiet Lake", image: lake.url, href: `/artists/${slug}#painting-${lake.id}` }, { id: "old", title: "Old lake", slug: "old-lake" }];
    const all = await find();
    expect(all.artists[0].image).toBe(face.url);
    expect(all.paintings.map((item: { credit?: string }) => item.credit)).toEqual(["© Living Painter", undefined]);
    expect((await find("artists")).hits[0].image).toBe(face.url);
    await Promise.all([hide(lake.id), hide(face.id)]);
    const after = await find();
    expect(after.artists[0].image).toBeNull();
    expect(after.paintings.map((item: { id: string }) => item.id)).toEqual(["old"]);
    expect((await find("paintings")).hits).toHaveLength(1);
  });

  it("draws the photo, the credit and the right link on the search cards", () => {
    expect(renderToStaticMarkup(createElement(ArtistCard, { slug, name: "Living Painter", image: face.url }))).toContain(`src="${face.url}"`);
    const card = renderToStaticMarkup(createElement(PaintingCard, { slug: "", title: "Quiet Lake", image: lake.url, href: `/artists/${slug}#painting-1`, credit: "© Living Painter" }));
    expect(card).toContain(`href="/artists/${slug}#painting-1"`);
    expect(card).toContain("© Living Painter");
  });
});
