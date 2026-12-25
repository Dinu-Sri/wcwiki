import { describe, expect, it } from "vitest";
import { type ArtistPart, EMPTY_PART, joinArtist, parseArtistPart } from "@/lib/profiles/artist-part";
import type { PublishedFact, PublishedImage, PublishedProfile } from "@/lib/profiles/published";

const workshop = { title: "Harbour light", starts: "2026-05-01", ends: "2026-05-03", place: "Perth", url: "https://example.org/w" };
const full: ArtistPart = {
  statement: "I paint water.", links: [{ platform: "instagram", url: "https://instagram.com/painter" }], workshops: [workshop],
  contact: { kind: "email", value: "studio@example.org" },
};
const parse = (more: object) => parseArtistPart({ ...full, ...more });

describe("parseArtistPart", () => {
  it("accepts a full and an empty part", () => {
    expect(parseArtistPart(full)).toEqual({ ok: true, value: full });
    expect(parseArtistPart(EMPTY_PART)).toEqual({ ok: true, value: EMPTY_PART });
  });
  it("removes source markers, which only staff text may have", () => {
    expect(parse({ statement: "Water.[source:1]" })).toMatchObject({ value: { statement: "Water." } });
  });
  it.each([
    ["an unknown field", { summary: "x" }], ["a long statement", { statement: "x".repeat(1201) }], ["a statement that is not text", { statement: 5 }],
    ["a link on the wrong site", { links: [{ platform: "instagram", url: "https://example.com/x" }] }],
    ["a script link", { links: [{ platform: "website", url: "javascript:alert(1)" }] }],
    ["two links for one site", { links: [full.links[0], full.links[0]] }],
    ["a catalogue link", { links: [{ platform: "wikidata", url: "https://www.wikidata.org/wiki/Q1" }] }],
    ["21 workshops", { workshops: Array(21).fill(workshop) }], ["a workshop without a place", { workshops: [{ ...workshop, place: "" }] }],
    ["a workshop that ends before it starts", { workshops: [{ ...workshop, ends: "2026-04-01" }] }],
    ["an impossible day", { workshops: [{ ...workshop, starts: "2026-02-30" }] }],
    ["a script address for a workshop", { workshops: [{ ...workshop, url: "javascript:alert(1)" }] }],
    ["a wrong email", { contact: { kind: "email", value: "no" } }], ["a script contact page", { contact: { kind: "page", value: "javascript:alert(1)" } }],
    ["an unknown contact", { contact: { kind: "phone", value: "1" } }],
  ])("refuses %s", (_name, more) => expect(parse(more).ok).toBe(false));
});

const link = (platform: string, url: string): PublishedFact => ({ id: platform, kind: "LINK", value: { platform, url }, result: "CONFIRMED", sources: [1], others: [] });
const image = (id: string, more: Partial<PublishedImage> = {}): PublishedImage => ({
  id, role: "PAINTING", right: "PUBLIC_DOMAIN", url: `/uploads/profiles/${id}.webp`, smallUrl: null, width: 1600, height: 900, title: id,
  year: null, credit: "c", sourceUrl: null, licence: null, note: null, cover: false, ...more,
});
const copy: PublishedProfile = {
  version: 1, name: "Test Painter", kind: "LIVING", summary: "s", biography: [], questions: [], sources: [],
  facts: [link("website", "https://painter.example.org"), link("instagram", "https://instagram.com/old")],
  images: [image("free", { cover: true }), image("shown", { right: "COMMENTARY" }), image("face", { role: "PORTRAIT", right: "COMMENTARY" })],
};
const at = (day: string) => new Date(`${day}T12:00:00Z`);
const join = (part: ArtistPart, images: PublishedImage[] = [], day = "2026-04-01") => joinArtist(copy, part, images, at(day));

describe("joinArtist", () => {
  it("uses the artist's link in place of the published one, and marks it", () => {
    const { facts } = join(full).profile;
    expect(facts.map((fact) => fact.value.url)).toEqual(["https://painter.example.org", "https://instagram.com/painter"]);
    expect(facts[1]).toMatchObject({ byArtist: true, sources: [] });
    expect(facts[0].byArtist).toBeUndefined();
  });
  it("shows the artist's paintings in place of commentary images only", () => {
    const ids = (images: PublishedImage[]) => join(full, images).profile.images.map((item) => item.id);
    expect(ids([])).toEqual(["free", "shown", "face"]);
    expect(ids([image("own", { byArtist: true })])).toEqual(["own", "free", "face"]);
  });
  it("uses the artist's cover, or the staff cover when they chose none", () => {
    const covers = (images: PublishedImage[]) => join(full, images).profile.images.filter((item) => item.cover).map((item) => item.id);
    expect(covers([image("own", { cover: true })])).toEqual(["own"]);
    expect(covers([image("own")])).toEqual(["free"]);
  });
  it("lists workshops by date until the day after they end", () => {
    const early = { ...workshop, title: "Early", starts: "2026-04-20", ends: null };
    const titles = (day: string) => join({ ...full, workshops: [workshop, early] }, [], day).workshops.map((item) => item.title);
    expect(titles("2026-04-01")).toEqual(["Early", "Harbour light"]);
    expect(titles("2026-04-20")).toEqual(["Early", "Harbour light"]);
    expect(titles("2026-05-03")).toEqual(["Harbour light"]);
    expect(titles("2026-05-05")).toEqual([]);
  });
});
