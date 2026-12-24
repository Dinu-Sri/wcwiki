import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { ArtistProfilePage } from "@/components/artist-profile/ArtistProfilePage";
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
