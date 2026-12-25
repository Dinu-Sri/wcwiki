import { describe, expect, it } from "vitest";
import {
  ARTIST_FILTERS, ARTIST_SORTS, choicesOf, choose, type ListedArtist, PAINTING_FILTERS, PAINTING_SORTS, paintingSet, type Picture, pictureOfHit,
  readAsked, stepFrom, withQuery,
} from "@/lib/browse";
import { isIn } from "@/components/layout/sections";
import { pickForStrip } from "@/lib/strip";

const flag = (code: string) => ({ code, label: code }) as Picture["flag"];
const picture = (id: string, more: Partial<Picture> = {}): Picture => ({
  id, title: id, year: null, artist: "Ann", artistSlug: "ann", image: `/${id}.webp`, full: `/${id}.webp`, href: `/p/${id}`,
  credit: null, creditLine: "", note: "", flag: flag("GB"), ...more,
});
const paintings = [
  picture("Boat", { year: 1850 }), picture("Ash", { year: 2004, artist: "Zed", artistSlug: "zed", flag: flag("AU") }),
  picture("Cove"), picture("Dune", { year: 1799, artist: "Zed", artistSlug: "zed", flag: flag("AU") }),
];
const ids = (asked: Record<string, string>) => choose(paintings, asked, PAINTING_FILTERS, PAINTING_SORTS).map(({ id }) => id);

describe("painting lists", () => {
  const cases: [Record<string, string>, string[]][] = [
    [{}, ["Ash", "Boat", "Cove", "Dune"]], [{ sort: "artist" }, ["Boat", "Cove", "Dune", "Ash"]],
    [{ sort: "oldest" }, ["Dune", "Boat", "Ash", "Cove"]], [{ sort: "newest" }, ["Ash", "Boat", "Dune", "Cove"]],
    [{ artist: "zed" }, ["Ash", "Dune"]], [{ country: "AU", period: "before-1800" }, ["Dune"]],
    [{ period: "unknown" }, ["Cove"]], [{ period: "1850-1899" }, ["Boat"]], [{ artist: "nobody" }, []],
  ];
  it.each(cases)("shows %j as %j", (asked, expected) => expect(ids(asked)).toEqual(expected));

  it("counts choices with the other filters on, and keeps periods in order", () => {
    const [artist, country, period] = PAINTING_FILTERS;
    const found = (asked: Record<string, string>, filter: typeof artist) =>
      choicesOf(paintings, asked, PAINTING_FILTERS, filter).map(({ label, count }) => [label, count]);
    expect(found({}, artist)).toEqual([["Ann", 2], ["Zed", 2]]);
    expect(found({ artist: "zed" }, country)).toEqual([["Australia", 2]]);
    expect(found({ artist: "zed" }, artist)).toEqual([["Ann", 2], ["Zed", 2]]);
    expect(found({}, period).map(([label]) => label)).toEqual(["Before 1800", "1850 to 1899", "Since 2000", "Year not known"]);
    // A choice that finds nothing stays visible, so it can be taken off again.
    expect(found({ artist: "zed", country: "GB" }, country)).toEqual([["Australia", 2], ["United Kingdom", 0]]);
  });

  it("reads only what it knows from the address", () => {
    const read = (query: string) => readAsked(new URLSearchParams(query), PAINTING_FILTERS, PAINTING_SORTS);
    expect(read("artist=zed&sort=newest&utm_source=x")).toEqual({ artist: "zed", sort: "newest" });
    expect(read("sort=title")).toEqual({});
    expect(read("sort=drop&country=")).toEqual({});
  });
});

it("filters and sorts artists", () => {
  const artist = (name: string, more: Partial<ListedArtist>): ListedArtist => ({
    id: name, name, slug: name, photo: null, flag: null, nationality: null, birthYear: null, deathYear: null, styles: [], paintings: 0, living: true, ...more,
  });
  const all = [artist("B", { birthYear: 1950, paintings: 8 }), artist("A", { paintings: 3 }), artist("C", { birthYear: 1775, living: false, paintings: 8 })];
  const names = (asked: Record<string, string>) => choose(all, asked, ARTIST_FILTERS, ARTIST_SORTS).map(({ name }) => name).join("");
  expect([names({}), names({ sort: "born" }), names({ sort: "paintings" }), names({ era: "living" }), names({ country: "unknown" })])
    .toEqual(["ABC", "CBA", "BCA", "AB", "ABC"]);
});

it("changes only the named parts of an address", () => {
  expect(withQuery("?artist=zed&view=1", { view: null })).toBe("?artist=zed");
  expect(withQuery("", { view: "a b" })).toBe("?view=a+b");
  expect(withQuery("?view=1", { view: null })).toBe("");
});

it("moves through a set and round its ends", () => {
  const set = ["a", "b", "c"];
  expect([stepFrom(set, "a", 1), stepFrom(set, "a", -1), stepFrom(set, "c", 1), stepFrom(["a"], "a", 1), stepFrom(["a"], "x", 1)])
    .toEqual(["b", "c", "a", "a", "x"]);
});

it("puts the other views of a painting next to it", () => {
  const set = paintingSet([picture("a"), picture("b")], "a", ["/a.webp", "/a2.webp"]);
  expect(set.map(({ id, full, href }) => [id, full, href])).toEqual([["a", "/a.webp", null], ["a-2", "/a2.webp", null], ["b", "/b.webp", "/p/b"]]);
});

it("reads both kinds of search result", () => {
  expect(pictureOfHit({ id: "1", title: "Übersetzt", picture: picture("1") })).toMatchObject({ title: "Übersetzt", href: "/p/1", artistSlug: "ann" });
  expect(pictureOfHit({ id: "2", title: "Old", slug: "old", artistName: "Ann", images: ["/x.webp"], year: 1840 }))
    .toMatchObject({ href: "/paintings/old", artist: "Ann", full: "/x.webp", year: 1840 });
});

it("gives every artist a place in the home page strip before anyone has two", () => {
  const all = [...Array.from({ length: 6 }, (_, i) => picture(`a${i}`)), picture("z", { artist: "Zed" }), picture("none", { artist: "Bob", image: null })];
  for (const turn of [0, 1, 5]) {
    const strip = pickForStrip(all, 4, turn);
    expect(strip).toHaveLength(4);
    expect(strip.slice(0, 2).map(({ artist }) => artist).sort()).toEqual(["Ann", "Zed"]);
    expect(new Set(strip.map(({ id }) => id)).size).toBe(4);
  }
  expect(pickForStrip([], 4, 3)).toEqual([]);
});

it("knows which section a page is in", () => {
  expect(isIn("/paintings/venice", "/paintings")).toBe(true);
  expect(isIn("/painting-references", "/paintings")).toBe(false);
});
