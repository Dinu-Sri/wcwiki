import fs from "fs/promises";
import os from "os";
import path from "path";
import PDFDocument from "pdfkit";
import sharp from "sharp";
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from "vitest";
import type { LivePage } from "@/lib/profiles/load";
import { profilePdf } from "@/lib/profiles/pdf";
import type { PublishedFact, PublishedImage } from "@/lib/profiles/published";
import { pictureFor } from "@/lib/profiles/share";
import { kept } from "@/lib/profiles/share-files";

const when = new Date("2026-03-04T00:00:00Z");
const fact = (id: string, kind: string, value: object, more: object = {}) =>
  ({ id, kind, value, result: "CONFIRMED", sources: [1], others: [], ...more }) as unknown as PublishedFact;
const picture = (id: string, width: number, height: number, more: object = {}) =>
  ({ id, role: "PAINTING", right: "PUBLIC_DOMAIN", url: "/uploads/profiles/a.webp", smallUrl: null, width, height, title: "Tide", year: 2020, credit: "Museum", sourceUrl: null, licence: null, note: null, cover: false, ...more }) as PublishedImage;
const source = { title: "Museum record", url: "https://museum.example.org/1", publisher: "Museum", author: null, isbn: null, archivedUrl: null, publishedOn: null, readAt: "2026-01-02T00:00:00.000Z" };
const page = (profile: object = {}, more: object = {}) => ({
  slug: "painter", firstPublishedAt: when, publishedAt: when, updatedAt: when, claimable: false, owner: null, statement: "", workshops: [], contact: null, paintings: [],
  profile: { version: 1, name: "Test Painter", kind: "HISTORICAL", summary: "Paints harbours.", biography: [{ heading: "Life", text: "Words." }], questions: [], facts: [], sources: [source], images: [], ...profile },
  ...more,
}) as unknown as LivePage;

type Printed = { text: string; font: string; x: number; y: number; right: number };
let printed: Printed[];
let images: number;
let folder: string;
beforeAll(async () => {
  folder = await fs.mkdtemp(path.join(os.tmpdir(), "pdf-"));
  vi.stubEnv("UPLOAD_DIR", folder);
  vi.stubEnv("SHARE_DIR", path.join(folder, "made"));
  await fs.mkdir(path.join(folder, "profiles"));
  await sharp({ create: { width: 60, height: 40, channels: 3, background: "#789" } }).webp().toFile(path.join(folder, "profiles", "a.webp"));
  const { text, image } = PDFDocument.prototype;
  vi.spyOn(PDFDocument.prototype, "text").mockImplementation(function (this: PDFKit.PDFDocument, ...args: unknown[]) {
    const [words, x, y, options] = args as [string, number, number, { width?: number } | undefined];
    const font = (this as unknown as { _font: { name: string } })._font.name;
    printed.push({ text: words, font, x, y, right: options?.width ? x + options.width : x + this.widthOfString(words) });
    return (text as (...all: unknown[]) => PDFKit.PDFDocument).apply(this, args);
  });
  vi.spyOn(PDFDocument.prototype, "image").mockImplementation(function (this: PDFKit.PDFDocument, ...args: unknown[]) {
    images += 1;
    return (image as (...all: unknown[]) => PDFKit.PDFDocument).apply(this, args);
  });
});
afterAll(() => fs.rm(folder, { recursive: true, force: true }));
beforeEach(() => {
  printed = [];
  images = 0;
});
const all = () => printed.map(({ text }) => text).join(" ");
const footer = 841.89 - 53;
/** Everything but the footer stays above it, and inside the page. */
function expectInside() {
  const body = printed.filter(({ y }) => y < 841.89 - 44.5 || y > 841.89 - 43.5);
  expect(Math.max(...body.map(({ y }) => y + 8))).toBeLessThanOrEqual(footer);
  expect(Math.max(...body.map(({ right }) => right))).toBeLessThanOrEqual(595.28 - 44);
}

describe("the PDF of a profile", () => {
  it("has no paintings of a living artist until they claim the page", async () => {
    const living = { kind: "LIVING", images: [picture("a", 1600, 900, { right: "OPEN_LICENCE", licence: "CC BY 4.0" })] };
    await profilePdf(page(living));
    expect(images).toBe(0);
    expect(pictureFor(page(living))).toBeNull();
    await profilePdf(page(living, { owner: "artist" }));
    expect(images).toBe(1);
  });

  it("never prints empty boxes for letters a font does not have", async () => {
    await profilePdf(page({ name: "Nguyễn Tuấn", facts: [fact("n", "NAME", { text: "簡忠威" }), fact("t", "TECHNIQUE", { text: "Wet (簡忠威) washes" })] }));
    expect(printed.find(({ text }) => text.startsWith("Nguyễn"))?.font).toMatch(/Geist/);
    expect(all()).not.toMatch(/[簡忠威]/);
    expect(all()).not.toContain("Full name");
    expect(all()).toContain("Wet washes");
    expect(all()).toContain("letters that this document cannot show");
    printed = [];
    await profilePdf(page({ name: "簡忠威" }));
    expect(printed.some(({ text }) => text === "painter")).toBe(true);
    printed = [];
    await profilePdf(page());
    expect(all()).not.toContain("cannot show");
  });

  it("keeps the statement in its column when one letter needs another font", async () => {
    await profilePdf(page({ kind: "LIVING" }, { owner: "artist", statement: "I sold my first harbour painting for €200 and a sheet of 30″ paper, → and then I kept going. ".repeat(4) }));
    const lines = printed.filter(({ text }) => /harbour|sheet|paper|going|sold/.test(text) && !/Paints/.test(text));
    expect(lines.length).toBeGreaterThan(5);
    expect(Math.max(...lines.map(({ right }) => right))).toBeLessThanOrEqual(45 + 505.28 - 165 - 27 + 1);
  });

  it("says who added a link", async () => {
    const links = { kind: "LIVING", facts: [fact("l", "LINK", { platform: "website", url: "https://x.example.org" }, { byArtist: true, sources: [] })] };
    await profilePdf(page(links, { owner: "representative" }));
    expect(all().replace(/\s+/g, " ")).toMatch(/added by the artist's representative/);
    printed = [];
    await profilePdf(page(links, { owner: "artist" }));
    expect(all().replace(/\s+/g, " ")).toMatch(/added by the artist\)/);
  });

  it("stays on the page with many museums, narrow pictures, and long credits and addresses", async () => {
    const museums = Array.from({ length: 90 }, (_, index) => fact(`c${index}`, "COLLECTION", { institution: `The Very Long Named Museum of Watercolour ${index}`, place: "Melbourne" }));
    const credit = "A very long credit line from a museum. ".repeat(12);
    const wide = picture("w", 2400, 700, { credit });
    await profilePdf(page({
      facts: museums, images: [wide, picture("n1", 100, 1400), picture("n2", 100, 1400), wide, wide, wide],
      sources: Array.from({ length: 40 }, () => ({ ...source, url: `https://museum.example.org/${"long".repeat(95)}` })),
    }));
    expectInside();
  });

  it("promises on the last page only what the live page has", async () => {
    await profilePdf(page());
    expect(all()).toContain("Scan the code for the newest version.");
    printed = [];
    await profilePdf(page({ questions: [{ question: "Q", answer: "A" }] }));
    expect(all()).toContain("answers to common questions");
    expect(all()).not.toContain("more paintings");
  });
});

it("a file that takes too long does not hold up the next one", async () => {
  await expect(kept("slow", "1", "jpg", () => new Promise(() => {}), 50)).rejects.toThrow("too long");
  expect((await kept("next", "1", "jpg", async () => Buffer.from("ok"))).toString()).toBe("ok");
});
