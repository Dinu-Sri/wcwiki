import fs from "fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { ArtistCard } from "@/components/cards/ArtistCard";
import { Flag } from "@/components/Flag";
import { COUNTRY_CODES, countryOf, flagOf } from "@/lib/flags";

const code = (text: string) => countryOf(text)?.code ?? null;

describe("the country in a text", () => {
  it.each([
    ["English", "GB"], ["British", "GB"], ["Scottish", "GB"], ["Swedish", "SE"], ["American", "US"], ["German", "DE"], ["Taiwanese", "TW"],
    ["Uruguayan", "UY"], ["Sri Lankan", "LK"], ["New Zealander", "NZ"], ["Sri Lanka", "LK"], ["Canberra, Australia", "AU"],
    ["Dongguan, China", "CN"], ["Hampshire, UK", "GB"], ["New York, USA", "US"], ["Turkey", "TR"], ["japanese", "JP"],
  ])("knows %s", (text, expected) => expect(code(text)).toBe(expected));

  it("takes the later nationality when someone moved", () => {
    expect(code("Croatian-born Australian")).toBe("AU");
  });

  it.each(["", "Worldwide", "Atlanta, Georgia", "European", "Paris"])("does not guess from %j", (text) => expect(code(text)).toBeNull());

  it("has a picture for every country it can name", () => {
    expect(COUNTRY_CODES.filter((item) => !fs.existsSync(`public/flags/${item}.svg`))).toEqual([]);
  });
});

describe("the flag of an artist", () => {
  const nationality = { kind: "NATIONALITY", value: { text: "Taiwanese" } };
  const home = { kind: "RESIDENCE", value: { text: "Melbourne, Australia" } };

  it("comes from the sourced nationality first", () => {
    expect(flagOf([home, nationality], "French")).toEqual({ code: "TW", label: "Taiwan" });
  });

  it("says so when it only shows where the artist lives", () => {
    expect(flagOf([home], null)).toEqual({ code: "AU", label: "Lives in Australia" });
  });

  it("uses the older record when the page has neither, and nothing when nobody knows", () => {
    expect(flagOf([], "French")).toEqual({ code: "FR", label: "France" });
    expect(flagOf([], null)).toBeNull();
  });
});

describe("where flags show", () => {
  it("names the country for people who cannot see the flag", () => {
    const html = renderToStaticMarkup(createElement(Flag, { flag: { code: "LK", label: "Sri Lanka" } }));
    expect(html).toContain('src="/flags/LK.svg"');
    expect(html).toContain('alt="Sri Lanka"');
    expect(renderToStaticMarkup(createElement(Flag, { flag: null }))).toBe("");
  });

  it("is on the search card", () => {
    const card = (flag: object | null) => renderToStaticMarkup(createElement(ArtistCard, { slug: "a", name: "A", flag } as never));
    expect(card({ code: "SE", label: "Sweden" })).toContain("/flags/SE.svg");
    expect(card(null)).not.toContain("/flags/");
  });
});
