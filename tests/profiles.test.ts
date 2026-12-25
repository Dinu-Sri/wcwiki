import fs from "fs/promises";
import os from "os";
import path from "path";
import type { ProfileKind, SourceLevel } from "@prisma/client";
import sharp from "sharp";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { deleteProfileImage, parseImageDetails, saveProfileImage } from "@/lib/profiles/images";
import { assessFact, type EvidenceInput } from "@/lib/profiles/rules";
import { parseBiography, parseQuestions, sourceIdsIn } from "@/lib/profiles/text";
import { parseFactValue } from "@/lib/profiles/values";

describe("parseFactValue", () => {
  it.each([
    ["NAME", { text: "J.M.W. Turner" }],
    ["NATIONALITY", { text: "English" }],
    ["RESIDENCE", { text: "Melbourne" }],
    ["TECHNIQUE", { text: "Wet in wet" }],
    ["BIRTH", { date: "1775-04-23", place: "London" }],
    ["BIRTH", { date: "1775", about: true }],
    ["DEATH", { date: "1851-12" }],
    ["TRAINING", { institution: "Royal Academy Schools", startYear: 1789 }],
    ["MEMBERSHIP", { organisation: "Royal Academy", role: "Academician", year: 1802 }],
    ["AWARD", { title: "Gold medal", organisation: "Society", year: 2001 }],
    ["EXHIBITION", { title: "Solo", venue: "Gallery", year: 2001, solo: true }],
    ["COLLECTION", { institution: "Tate" }],
    ["BOOK", { title: "Watercolour", isbn: "9780000000000" }],
    ["PRESS", { title: "Interview", publication: "Magazine", url: "https://example.org/a" }],
    ["TEACHING", { title: "Workshop" }],
    ["EVENT", { year: 1842, text: "Paints the Rigi" }],
    ["LINK", { platform: "instagram", url: "https://instagram.com/a" }],
  ] as const)("accepts %s %o", (kind, value) => {
    expect(parseFactValue(kind, value)).toEqual({ ok: true, value });
  });

  it.each([
    ["instagram", "https://example.com/x"], ["instagram", "https://instagram.com.example.com/x"],
    ["ulan", "https://example.org/500026846"], ["wikidata", "https://en.wikipedia.org/wiki/Turner"],
  ])("refuses a %s link to %s", (platform, url) => {
    expect(parseFactValue("LINK", { platform, url }).ok).toBe(false);
  });

  it.each([
    ["website", "https://example.org"], ["x", "https://twitter.com/a"], ["youtube", "https://www.youtube.com/@a"],
    ["ulan", "http://vocab.getty.edu/ulan/500026846"], ["wikidata", "https://www.wikidata.org/wiki/Q159758"],
  ])("accepts a %s link to %s", (platform, url) => {
    expect(parseFactValue("LINK", { platform, url }).ok).toBe(true);
  });

  it("trims text and drops empty optional fields", () => {
    expect(parseFactValue("COLLECTION", { institution: " Tate ", place: " " })).toEqual({
      ok: true, value: { institution: "Tate" },
    });
  });

  it.each([
    ["an impossible day", "BIRTH", { date: "1775-02-30" }],
    ["a future date", "BIRTH", { date: "2999" }],
    ["a date in words", "BIRTH", { date: "April 1775" }],
    ["an unknown field", "AWARD", { title: "x", organisation: "y", extra: 1 }],
    ["a missing field", "AWARD", { title: "x" }],
    ["an empty title", "AWARD", { title: " ", organisation: "y" }],
    ["a year as text", "EVENT", { year: "1842", text: "x" }],
    ["a script link", "LINK", { platform: "website", url: "javascript:alert(1)" }],
    ["an unknown platform", "LINK", { platform: "myspace", url: "https://example.org" }],
    ["text over the limit", "NAME", { text: "x".repeat(301) }],
    ["nothing", "NAME", null],
    ["a list", "NAME", ["x"]],
  ] as const)("refuses %s", (_, kind, value) => {
    expect(parseFactValue(kind, value).ok).toBe(false);
  });
});

describe("assessFact", () => {
  const from = (
    level: SourceLevel, id: string, more: Partial<EvidenceInput> = {}, originGroup: string | null = null,
    where: { url?: string; isbn?: string } = {}
  ): EvidenceInput => ({
    stance: "SUPPORTS", originalRecord: false, locator: null, otherValue: null, source: { id, level, originGroup, url: null, isbn: null, ...where }, ...more,
  });
  const award = { kind: "AWARD" as const, value: { title: "Gold medal", organisation: "Society" } };
  const result = (fact: Parameters<typeof assessFact>[0], evidence: EvidenceInput[], kind: ProfileKind = "LIVING") =>
    assessFact(fact, kind, evidence).result;

  it.each([
    ["nothing", [], "BLOCKED"],
    ["one newspaper", [from("PRESS", "a")], "BLOCKED"],
    ["two newspapers", [from("PRESS", "a"), from("PRESS", "b")], "CONFIRMED"],
    ["the same text on two sites", [from("PRESS", "a", {}, "wire"), from("PRESS", "b", {}, "wire")], "BLOCKED"],
    ["the award body's own record", [from("OFFICIAL", "a", { originalRecord: true })], "CONFIRMED"],
    ["one museum page that is not the record", [from("OFFICIAL", "a")], "BLOCKED"],
    ["the artist's site and book", [from("ARTIST", "a"), from("ARTIST", "b")], "BLOCKED"],
    ["the artist and a newspaper", [from("ARTIST", "a"), from("PRESS", "b")], "CONFIRMED"],
    ["the artist and a newspaper repeating them", [from("ARTIST", "a", {}, "cv"), from("PRESS", "b", {}, "cv")], "BLOCKED"],
    ["a newspaper and Wikipedia", [from("PRESS", "a"), from("LEAD", "b")], "BLOCKED"],
    ["a newspaper and a book with no page", [from("PRESS", "a"), from("BOOK", "b")], "BLOCKED"],
    ["a page entered twice", [
      from("PRESS", "a", {}, null, { url: "https://www.example.org/a/#top" }), from("PRESS", "b", {}, null, { url: "http://example.org/a" }),
    ], "BLOCKED"],
    ["two pages of one site", [
      from("PRESS", "a", {}, null, { url: "https://example.org/?id=1" }), from("PRESS", "b", {}, null, { url: "https://example.org/?id=2" }),
    ], "CONFIRMED"],
    ["a book entered twice", [
      from("BOOK", "a", { locator: "p. 12" }, null, { isbn: "978-0-306-40615-7" }), from("BOOK", "b", { locator: "p. 40" }, null, { isbn: "0306406152" }),
    ], "BLOCKED"],
    ["a source and one marked as the same text", [from("PRESS", "a"), from("PRESS", "b", {}, "a")], "BLOCKED"],
    ["copies joined through a third source", [
      from("PRESS", "a", {}, "wire"), from("PRESS", "b", {}, "wire", { url: "https://example.org/b" }), from("PRESS", "c", {}, null, { url: "https://example.org/b" }),
    ], "BLOCKED"],
    ["a newspaper and a book page", [from("PRESS", "a"), from("BOOK", "b", { locator: "p. 12" })], "CONFIRMED"],
  ] as const)("an award from %s", (_, evidence, expected) => {
    expect(result(award, [...evidence])).toBe(expected);
  });

  it.each([
    ["TRAINING", { institution: "College" }, "ARTIST", "ACCORDING_TO_ARTIST"],
    ["TRAINING", { institution: "College" }, "PRESS", "CONFIRMED"],
    ["BIRTH", { date: "1952" }, "ARTIST", "ACCORDING_TO_ARTIST"],
    ["LINK", { platform: "website", url: "https://example.org" }, "ARTIST", "CONFIRMED"],
    ["TEACHING", { title: "Workshop" }, "ARTIST", "CONFIRMED"],
    ["COLLECTION", { institution: "Museum" }, "ARTIST", "BLOCKED"],
    ["MEMBERSHIP", { organisation: "Society" }, "ARTIST", "BLOCKED"],
    ["TECHNIQUE", { text: "Wet in wet" }, "LEAD", "BLOCKED"],
  ] as const)("%s %o from one %s source is %s", (kind, value, level, expected) => {
    expect(result({ kind, value }, [from(level, "a")])).toBe(expected);
  });

  it("keeps a living artist's full birth date private unless they published it", () => {
    const two = [from("PRESS", "a"), from("PRESS", "b")];
    const full = { kind: "BIRTH" as const, value: { date: "1952-04-03" } };
    expect(result(full, two)).toBe("BLOCKED");
    expect(result({ kind: "BIRTH", value: { date: "1952" } }, two)).toBe("CONFIRMED");
    expect(result(full, [...two, from("ARTIST", "c")])).toBe("CONFIRMED");
    expect(result(full, two, "HISTORICAL")).toBe("CONFIRMED");
  });

  it("keeps a third party's full birth date out of the other version too", () => {
    const two = [from("PRESS", "a"), from("PRESS", "b")];
    const other = (otherValue: string, level: SourceLevel = "PRESS") => from(level, "c", { stance: "CONTRADICTS", otherValue });
    const year = { kind: "BIRTH" as const, value: { date: "1952" } };
    expect(result(year, [...two, other("3 April 1953")])).toBe("BLOCKED");
    expect(result(year, [...two, other("1953")])).toBe("DISPUTED");
    expect(result(year, [...two, other("3 April 1953", "ARTIST")])).toBe("DISPUTED");
    expect(result(year, [...two, other("3 April 1953")], "HISTORICAL")).toBe("DISPUTED");
    const full = { kind: "BIRTH" as const, value: { date: "1952-04-03" } };
    expect(result(full, [...two, from("ARTIST", "d"), other("3 April 1953")])).toBe("DISPUTED");
  });

  it("does not ignore a book that disagrees but has no page number", () => {
    const book = from("BOOK", "c", { stance: "CONTRADICTS", otherValue: "Silver" });
    const verdict = assessFact(award, "LIVING", [from("PRESS", "a"), from("PRESS", "b"), book]);
    expect(verdict.result).toBe("BLOCKED");
    expect(verdict.reasons.join()).toContain("page number");
  });

  it("refuses a death on a living artist's profile", () => {
    const death = { kind: "DEATH" as const, value: { date: "2020" } };
    const two = [from("PRESS", "a"), from("PRESS", "b")];
    expect(result(death, two)).toBe("BLOCKED");
    expect(result(death, two, "HISTORICAL")).toBe("CONFIRMED");
  });

  it("marks a disagreement and needs the other version", () => {
    const two = [from("PRESS", "a"), from("PRESS", "b")];
    const against = (more: Partial<EvidenceInput>, level: SourceLevel = "PRESS") => from(level, "c", { stance: "CONTRADICTS", ...more });
    expect(result(award, [...two, against({ otherValue: "Silver medal" })])).toBe("DISPUTED");
    expect(result(award, [...two, against({})])).toBe("BLOCKED");
    expect(result(award, [...two, against({ otherValue: "Silver" }, "LEAD")])).toBe("CONFIRMED");
  });

  it("explains every refusal and nothing else", () => {
    expect(assessFact(award, "LIVING", []).reasons).not.toEqual([]);
    expect(assessFact(award, "LIVING", [from("PRESS", "a"), from("PRESS", "b")]).reasons).toEqual([]);
  });
});

describe("written text", () => {
  it("lists each source once, in order", () => {
    expect(sourceIdsIn("A [source:x]. B [source:y][source:x]")).toEqual(["x", "y"]);
    expect(sourceIdsIn("No sources")).toEqual([]);
  });

  it("accepts sections and questions", () => {
    expect(parseBiography([{ heading: " Early life ", text: "Born." }])).toEqual([{ heading: "Early life", text: "Born." }]);
    expect(parseQuestions([{ question: "Who?", answer: "A painter." }])).toEqual([{ question: "Who?", answer: "A painter." }]);
    expect(parseBiography([])).toEqual([]);
  });

  it.each([
    ["an object", {}], ["text", "<p>x</p>"], ["no heading", [{ text: "x" }]], ["an empty heading", [{ heading: " ", text: "x" }]],
    ["an extra field", [{ heading: "a", text: "b", html: "c" }]], ["13 sections", Array(13).fill({ heading: "a", text: "b" })],
  ])("refuses a biography that is %s", (_, input) => {
    expect(parseBiography(input)).toBeNull();
  });
});

describe("profile images", () => {
  const commentary = {
    role: "PAINTING", right: "COMMENTARY", title: "Harbour", credit: "© Painter",
    sourceUrl: "https://example.org/harbour", note: "The washes are left to run together. ".repeat(3),
  };

  it("accepts a commentary painting with its note, credit and source", () => {
    expect(parseImageDetails(commentary)).toMatchObject({ ok: true, value: { title: "Harbour", year: null, rightNote: null } });
  });

  it.each([
    ["no title", { title: "" }], ["no credit", { credit: " " }],
    ["no source", { sourceUrl: null }], ["a short note", { note: "Lovely painting." }], ["a padded note", { note: `Short${" ".repeat(90)}note` }],
    ["a script link", { sourceUrl: "javascript:alert(1)" }], ["an unknown right", { right: "FAIR" }], ["a year in words", { year: "old" }],
    ["an unknown field", { url: "/uploads/x.webp" }],
    ["permission without saying whose", { right: "PERMITTED" }], ["an unnamed licence", { right: "OPEN_LICENCE" }],
    ["an artist's image without saying when", { right: "ARTIST_PROVIDED" }],
  ])("refuses %s", (_, change) => {
    expect(parseImageDetails({ ...commentary, ...change }).ok).toBe(false);
  });

  it("accepts a small credited portrait without a note, but not without its source or credit", () => {
    const portrait = { ...commentary, role: "PORTRAIT", note: null };
    expect(parseImageDetails(portrait)).toMatchObject({ ok: true, value: { role: "PORTRAIT", right: "COMMENTARY", note: null } });
    expect(parseImageDetails({ ...portrait, sourceUrl: null }).ok).toBe(false);
    expect(parseImageDetails({ ...portrait, credit: "" }).ok).toBe(false);
  });

  it("accepts a public domain painting without a note", () => {
    expect(parseImageDetails({ role: "PAINTING", right: "PUBLIC_DOMAIN", title: "Rigi", credit: "Museum", year: 1842 }).ok).toBe(true);
  });

  describe("saving", () => {
    let folder: string;
    beforeAll(async () => {
      folder = await fs.mkdtemp(path.join(os.tmpdir(), "wcwiki-images-"));
      vi.stubEnv("UPLOAD_DIR", folder);
    });
    afterAll(async () => {
      vi.unstubAllEnvs();
      await fs.rm(folder, { recursive: true });
    });

    it.each([
      ["COMMENTARY", 2000, 1000, 600, 300], ["COMMENTARY", 1000, 2000, 300, 600], ["COMMENTARY", 200, 100, 200, 100],
      ["PUBLIC_DOMAIN", 2000, 1000, 1920, 960],
    ] as const)("fits a %s image of %i x %i to %i x %i, and can delete it", async (right, width, height, w, h) => {
      const file = await sharp({ create: { width, height, channels: 3, background: "#456" } }).png().toBuffer();
      const saved = await saveProfileImage(file, right);
      expect(saved).toMatchObject({ width: w, height: h, url: expect.stringMatching(/^\/uploads\/profiles\/[\w-]+\.webp$/) });
      const stored = path.join(folder, saved.url.replace("/uploads/", ""));
      expect(await sharp(await fs.readFile(stored)).metadata()).toMatchObject({ width: w, height: h, format: "webp" });
      await deleteProfileImage(saved.url);
      await expect(fs.access(stored)).rejects.toThrow();
    });
  });
});
