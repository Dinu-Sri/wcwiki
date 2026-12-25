import { randomUUID } from "crypto";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";
import ArtistsPage from "@/app/[locale]/artists/page";
import ArtistPage from "@/app/[locale]/artists/[slug]/page";
import { ProfileHero } from "@/components/artist-profile/ProfileHero";
import { db } from "@/lib/db";
import { withLiveArtistPhotos } from "@/lib/profiles/listed";
import { loadPublished } from "@/lib/profiles/load";
import { signOut } from "./helpers";

vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));
// Its web fonts load only inside Next.js.
vi.mock("@/components/artist-profile/ArtistProfilePage", () => ({ ArtistProfilePage: () => null }));

beforeEach(async () => void (await signOut()));

const AUSTRALIA = 'alt="Lives in Australia"';
async function living() {
  const slug = `flag-${randomUUID().slice(0, 8)}`;
  const artist = await db.artist.create({ data: { name: "Flag Painter", slug } });
  const when = new Date("2026-03-04");
  const fact = { id: "f1", kind: "RESIDENCE", value: { text: "Melbourne, Australia" }, sources: [1], status: "CONFIRMED" };
  await db.artistProfile.create({
    data: {
      name: artist.name, slug, kind: "LIVING", artistId: artist.id, state: "PUBLISHED", publishedAt: when, firstPublishedAt: when,
      published: { version: 1, name: artist.name, kind: "LIVING", summary: "", biography: [], questions: [], facts: [fact], sources: [{ n: 1, title: "T", level: "PRESS" }], images: [] } as never,
    },
  });
  return { slug, artist };
}

describe("country flags", () => {
  it("shows in the artist list and on the artist's page", async () => {
    const { slug } = await living();
    const list = renderToStaticMarkup(await ArtistsPage({ params: Promise.resolve({ locale: "en" }) }));
    expect(list).toContain(AUSTRALIA);
    expect(renderToStaticMarkup(createElement(ProfileHero, { page: (await loadPublished(slug))! }))).toContain(AUSTRALIA);
  });

  it("shows on a page that staff have not rebuilt yet", async () => {
    const slug = `old-${randomUUID().slice(0, 8)}`;
    await db.artist.create({ data: { name: "Older Painter", slug, nationality: "French" } });
    const page = renderToStaticMarkup(await ArtistPage({ params: Promise.resolve({ locale: "en", slug }) } as never));
    expect(page).toContain('alt="France"');
  });

  it("is added to search results from the live page, not from the index", async () => {
    const { artist } = await living();
    const [found, other] = await withLiveArtistPhotos([{ id: artist.id, flag: { code: "FR", label: "x" } }, { id: "gone", nationality: "Swedish" }]);
    expect(found.flag).toEqual({ code: "AU", label: "Lives in Australia" });
    expect(other.flag).toEqual({ code: "SE", label: "Sweden" });
  });
});
