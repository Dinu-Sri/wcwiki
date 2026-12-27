import type { Choice, Filter, Picture, Sort } from "@/lib/browse";

/** One reference photo in a list or in the picture viewer. The photographer stands in the place of the artist. */
export type ListedReference = Picture & {
  slug: string; category: Choice | null; country: string | null; city: string | null; tags: string[];
  saves: number; added: number; download: string;
};

type Row = {
  id: string; slug: string; title: string; description: string | null; tags: string[]; country: string | null; city: string | null; takenAt: Date | null;
  previewUrl: string; thumbnailUrl: string; fullImageUrl: string | null; attributionName: string | null; saveCount: number; createdAt: Date;
  category: { name: string; slug: string } | null; submittedBy: { name: string | null };
};
export const listedReferenceInclude = { category: { select: { name: true, slug: true } }, submittedBy: { select: { name: true } } } as const;

export function toListedReference(row: Row): ListedReference {
  const taken = row.takenAt?.toLocaleDateString("en-GB", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" });
  return {
    id: row.id, slug: row.slug, title: row.title, year: null, artist: row.attributionName || row.submittedBy.name || "wcWIKI contributor", artistSlug: null,
    image: row.thumbnailUrl, full: row.previewUrl, href: `/painting-references/${row.slug}`, credit: null,
    creditLine: [[row.city, row.country].filter(Boolean).join(", "), taken, "CC BY 4.0"].filter(Boolean).join(" · "),
    note: row.description ?? "", flag: null, category: row.category && { value: row.category.slug, label: row.category.name },
    country: row.country, city: row.city, tags: row.tags, saves: row.saveCount, added: row.createdAt.getTime(), download: row.fullImageUrl || row.previewUrl,
  };
}

const asValue = (text: string) => text.toLowerCase().normalize("NFD").replace(/\p{M}/gu, "").replace(/[^\p{L}\p{N}]+/gu, "-").replace(/^-|-$/g, "");
const named = (text: string | null): Choice => (text ? { value: asValue(text), label: text } : { value: "unknown", label: "Not known" });
export const photographerValue = ({ artist }: ListedReference) => asValue(artist);

export const REFERENCE_FILTERS: Filter<ListedReference>[] = [
  { name: "category", label: "Subject", any: "All subjects", read: ({ category }) => category ?? { value: "unknown", label: "Other" } },
  // A city of the country before would leave an empty list.
  { name: "country", label: "Country", any: "All countries", read: ({ country }) => named(country), resets: ["city"] },
  { name: "city", label: "City or place", any: "All places", read: ({ city }) => named(city) },
  { name: "by", label: "Photographer", any: "All photographers", read: ({ artist }) => named(artist) },
];
const newest = (a: ListedReference, b: ListedReference) => b.added - a.added;
export const REFERENCE_SORTS: Sort<ListedReference>[] = [
  { value: "newest", label: "Newest first", compare: newest },
  { value: "popular", label: "Most saved first", compare: (a, b) => b.saves - a.saves || newest(a, b) },
  { value: "title", label: "Title, A to Z", compare: (a, b) => a.title.localeCompare(b.title, "en") },
];

/** The photos that hold every word somewhere in their details. */
export function searchReferences(items: ListedReference[], text: string) {
  const words = text.toLowerCase().split(/\s+/).filter(Boolean);
  if (!words.length) return items;
  return items.filter((item) => {
    const all = [item.title, item.note, item.artist, item.city, item.country, item.category?.label, ...item.tags].join(" ").toLowerCase();
    return words.every((word) => all.includes(word));
  });
}
