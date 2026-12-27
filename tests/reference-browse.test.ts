import { expect, it } from "vitest";
import { above } from "@/components/layout/sections";
import { choicesOf, choose } from "@/lib/browse";
import { REFERENCE_FILTERS, REFERENCE_SORTS, searchReferences, toListedReference } from "@/lib/reference-browse";

const photo = (id: string, more: object = {}) => toListedReference({
  id, slug: id, title: id, description: null, tags: [], country: null, city: null, takenAt: null, previewUrl: "/p", thumbnailUrl: "/t", fullImageUrl: null,
  attributionName: null, saveCount: 0, createdAt: new Date(0), category: null, submittedBy: { name: "Ann" }, ...more,
});
const photos = [
  photo("a", { country: "Switzerland", city: "Mürren", saveCount: 2, tags: ["snow"] }),
  photo("b", { country: "Switzerland", city: "Zurich", createdAt: new Date(5), attributionName: "Zed", takenAt: new Date("2024-03-05") }),
  photo("c", { country: "Sri Lanka", city: "Kandy", createdAt: new Date(9), description: "Quiet lake with snow-white birds" }), photo("d"),
];
const ids = (asked: Record<string, string>) => choose(photos, asked, REFERENCE_FILTERS, REFERENCE_SORTS).map(({ id }) => id).join("");

it("filters reference photos by place and photographer", () => {
  expect([ids({}), ids({ sort: "popular" }), ids({ country: "switzerland" }), ids({ city: "murren" }), ids({ country: "unknown" }), ids({ by: "zed" })])
    .toEqual(["cbad", "acbd", "ba", "a", "d", "b"]);
  const [, , city] = REFERENCE_FILTERS;
  expect(choicesOf(photos, { country: "switzerland" }, REFERENCE_FILTERS, city).map(({ label }) => label)).toEqual(["Mürren", "Zurich"]);
});

it("finds photos by words from any detail", () => {
  const found = (text: string) => searchReferences(photos, text).map(({ id }) => id).join("");
  expect([found("snow"), found("SNOW kandy"), found("zed"), found("  "), found("desert")]).toEqual(["ac", "c", "b", "abcd", ""]);
  expect(photos[1].creditLine).toBe("Zurich, Switzerland · 5 March 2024 · CC BY 4.0");
});

it("knows the page above", () => {
  const up = (path: string) => above(path)?.url ?? null;
  expect(["/", "/paintings", "/paintings/x", "/artists/x/paintings", "/members/x", "/admin/users", "/edit/artist/x", "/edit/article/new", "/privacy"].map(up))
    .toEqual([null, null, "/paintings", "/artists/x", "/community", "/admin", "/artists/x", "/articles", null]);
});
