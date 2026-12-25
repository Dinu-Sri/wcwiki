import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ArtistProfilePage } from "@/components/artist-profile/ArtistProfilePage";
import { PublishPanel } from "@/components/admin/profiles/PublishPanel";
import type { LivePage } from "@/lib/profiles/load";
import { profileSchemas } from "@/lib/profiles/schema";

vi.mock("@/components/artist-profile/fonts", () => ({ display: { variable: "font" } }));
vi.mock("@/components/layout/Header", () => ({ Header: () => null }));
vi.mock("@/components/layout/Footer", () => ({ Footer: () => null }));

const when = new Date("2026-03-04T00:00:00Z");
const empty: LivePage = {
  slug: "painter", firstPublishedAt: when, publishedAt: when, updatedAt: when, claimable: true, owner: null, statement: "", workshops: [], contact: null, paintings: [],
  profile: { version: 1, name: "Test Painter", kind: "LIVING", summary: "Paints harbours.", biography: [{ heading: "Life", text: "Words." }], questions: [], facts: [], sources: [], images: [] },
};
const kept: LivePage = {
  ...empty, claimable: false, owner: "artist", updatedAt: new Date("2026-04-05T00:00:00Z"), statement: "I paint water.\n\n<b>Always</b> water.",
  workshops: [{ title: "Harbour light", starts: "2026-05-01", ends: "2026-05-03", place: "Perth", url: "https://example.org/w" }],
  contact: { kind: "email", value: "studio@example.org" },
  profile: {
    ...empty.profile,
    facts: [{ id: "a", kind: "LINK", value: { platform: "website", url: "https://painter.example.org" }, result: "CONFIRMED", sources: [], others: [], byArtist: true }],
    images: [{ id: "i", role: "PAINTING", right: "ARTIST_PROVIDED", url: "/i.webp", smallUrl: null, width: 900, height: 600, title: "Harbour", year: 2024, credit: "© Test Painter", sourceUrl: null, licence: null, note: "38 x 56 cm", cover: false, byArtist: true }],
  },
};
const show = (page: LivePage, more: object = {}) => renderToStaticMarkup(createElement(ArtistProfilePage, { page, ...more }));

describe("the verified page", () => {
  it("has the badge and what the artist added, and no claim banner", () => {
    const html = show(kept);
    for (const text of [
      "Verified by the artist", "I paint water.", "&lt;b&gt;Always&lt;/b&gt;", "written for wcWIKI", "Harbour light", "1 to 3 May 2026", "Perth",
      "mailto:studio@example.org", "Chosen by the artist", "added by the artist", "maintained by the artist", "5 April 2026",
    ]) expect(html).toContain(text);
    expect(html).not.toContain("Is this you?");
    expect(html).not.toContain("Edit your page");
    expect(html.match(/<a [^>]*example\.org\/w[^>]*>/)?.[0]).toContain("ugc nofollow");
    expect(show(kept, { isOwner: true })).toContain('href="/my-page"');
  });

  it("does not call a representative the artist", () => {
    const html = show({ ...kept, owner: "representative" });
    expect(html).toContain("Kept by the artist&#x27;s representative");
    for (const text of ["Verified by the artist", "maintained by the artist.", "Chosen by the artist.", "(added by the artist)"]) expect(html).not.toContain(text);
  });

  it("leaves out what the artist left empty", () => {
    const html = show({ ...empty, claimable: false, owner: "artist" });
    for (const text of ["written for wcWIKI", "Contact the artist", "Work with", "Teaching", "Paintings"]) expect(html).not.toContain(text);
    expect(html).toContain("Verified by the artist");
  });

  it("looks as before while nobody keeps it", () => {
    const html = show(empty);
    expect(html).toContain("Is this you?");
    expect(html).toContain("Written and reviewed by wcWIKI staff writers.");
    expect(html).not.toContain("Verified by the artist");
  });
});

it("the schema has the artist's workshops and links, but no contact address or statement", () => {
  const schemas = profileSchemas(kept, "https://wiki.test");
  expect(schemas.filter((schema) => schema["@type"] === "EducationEvent")).toEqual([
    expect.objectContaining({ name: "Harbour light", startDate: "2026-05-01", endDate: "2026-05-03", location: expect.objectContaining({ name: "Perth" }) }),
  ]);
  const text = JSON.stringify(schemas);
  expect(text).toContain("https://painter.example.org");
  expect(text).toContain('"copyrightNotice":"© Test Painter"');
  expect(text).not.toContain("studio@");
  expect(text).not.toContain("I paint water");
  expect(schemas[0]).toMatchObject({ dateModified: "2026-04-05T00:00:00.000Z" });
});

describe("the panel beside the summary", () => {
  const fact = (id: string, kind: string, value: object) => ({ id, kind, value, result: "CONFIRMED", sources: [], others: [] });
  const withFacts = (...facts: object[]) => show({ ...empty, profile: { ...empty.profile, facts: facts as never } });
  const panelOf = (html: string) => html.match(/<aside[^]*?<\/aside>/)?.[0] ?? "";

  it("holds the key facts, awards, books and every link, before the biography", () => {
    const html = withFacts(
      fact("b", "BIRTH", { date: "1952", place: "Zagreb" }),
      fact("w", "AWARD", { title: "Gold Medal", organisation: "Society", year: 2019 }),
      fact("k", "BOOK", { title: "On Water", year: 2002 }),
      fact("l", "LINK", { platform: "website", url: "https://painter.example.org/" }),
      fact("i", "LINK", { platform: "instagram", url: "https://www.instagram.com/painter" }),
    );
    const panel = panelOf(html);
    for (const text of ["Test Painter", "1952, Zagreb", "Gold Medal", "On Water", "painter.example.org", "Instagram"]) expect(panel).toContain(text);
    expect(html.indexOf("<aside")).toBeLessThan(html.indexOf('id="biography"'));
    expect(html.match(/instagram\.com\/painter/g)).toHaveLength(1);
  });

  it("names only the three newest awards and leads to the rest", () => {
    const awards = [2001, 2004, 2003, 2019].map((year) => fact(`a${year}`, "AWARD", { title: `Prize ${year}`, organisation: "Society", year }));
    const panel = panelOf(withFacts(...awards));
    expect(panel).toContain("Prize 2019");
    expect(panel).not.toContain("Prize 2001");
    expect(panel).toMatch(/href="#career"[^>]*>All 4 awards/);
  });

  it("shows a credited portrait before any fact is checked, with its source and a way to have it removed", () => {
    const face = { ...kept.profile.images[0], id: "f", role: "PORTRAIT" as const, right: "COMMENTARY" as const, url: "/f.webp", title: "Test Painter at work", credit: "Photo: A. Friend", sourceUrl: "https://www.example.org/about", byArtist: undefined };
    const page = { ...empty, profile: { ...empty.profile, images: [face] } };
    const panel = panelOf(show(page));
    for (const text of ["/f.webp", "Photo: A. Friend", 'href="https://www.example.org/about"', "Ask us to remove this image"]) expect(panel).toContain(text);
    expect(panelOf(show(page, { preview: true }))).not.toContain("Ask us to remove");
    const free = { ...page, profile: { ...page.profile, images: [{ ...face, right: "PUBLIC_DOMAIN" as const }] } };
    expect(panelOf(show(free))).not.toContain("Ask us to remove");
  });

  it("is left out when there is nothing to put in it", () => {
    expect(show(empty)).not.toContain("<aside");
  });
});

describe("the publishing screen", () => {
  const waiting = (state: string, results: string[]) => renderToStaticMarkup(createElement(PublishPanel, {
    unsaved: false, send: async () => null,
    profile: {
      id: "p", slug: "painter", state, live: state === "PUBLISHED", publishedAt: when.toISOString(), firstPublishedAt: null, updatedAt: when.toISOString(), problems: [],
      facts: results.map((result, index) => ({ id: String(index), status: "PROPOSED", verdict: { result, reasons: [] } })),
    } as never,
  }));

  it("says what the page lacks while checked facts wait, also after publishing", () => {
    for (const state of ["IN_REVIEW", "PUBLISHED"]) {
      const html = waiting(state, ["CONFIRMED", "DISPUTED", "BLOCKED"]);
      expect(html).toContain("2 facts are ready but not approved");
    }
    expect(waiting("IN_REVIEW", ["CONFIRMED"])).toContain("1 fact is ready but not approved");
  });

  it("does not warn about facts that still need sources", () => {
    expect(waiting("PUBLISHED", ["BLOCKED"])).not.toContain("not approved");
  });
});
