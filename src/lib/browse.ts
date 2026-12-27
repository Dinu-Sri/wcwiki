import type { FlagInfo } from "@/lib/flags";

/** One painting in a list or in the picture viewer. */
export type Picture = {
  id: string;
  title: string;
  year: number | null;
  artist: string;
  artistSlug: string | null;
  /** The small file, for lists. */
  image: string | null;
  /** The large file, for the viewer. */
  full: string | null;
  /** The page or the place that says more. Null when the viewer stands there already. */
  href: string | null;
  /** The copyright line a list must show. */
  credit: string | null;
  /** Credit and licence, as the viewer shows them. */
  creditLine: string;
  note: string;
  flag: FlagInfo | null;
};

export type ListedArtist = {
  id: string; name: string; slug: string; photo: string | null; flag: FlagInfo | null; nationality: string | null;
  birthYear: number | null; deathYear: number | null; styles: string[]; paintings: number; living: boolean;
};

export type Choice = { value: string; label: string };
export type Filter<T> = { name: string; label: string; any: string; read: (item: T) => Choice; order?: string[]; /** Filters that lose their meaning when this one changes. */ resets?: string[] };
export type Sort<T> = { value: string; label: string; compare: (a: T, b: T) => number };
/** What the address asks for: filter names and "sort". */
export type Asked = Record<string, string>;

const countryNames = new Intl.DisplayNames("en", { type: "region" });
const readCountry = ({ flag }: { flag: FlagInfo | null }): Choice =>
  flag ? { value: flag.code, label: countryNames.of(flag.code) ?? flag.code } : { value: "unknown", label: "Not known" };

const PERIODS: (Choice & { until: number })[] = [
  { value: "before-1800", label: "Before 1800", until: 1799 },
  { value: "1800-1849", label: "1800 to 1849", until: 1849 },
  { value: "1850-1899", label: "1850 to 1899", until: 1899 },
  { value: "1900-1999", label: "1900 to 1999", until: 1999 },
  { value: "since-2000", label: "Since 2000", until: Infinity },
];
const UNKNOWN_YEAR = { value: "unknown", label: "Year not known" };
const periodOf = (year: number | null): Choice => (year === null ? UNKNOWN_YEAR : PERIODS.find(({ until }) => year <= until)!);

const byText = (a: string, b: string) => a.localeCompare(b, "en");
const byTitle = (a: Picture, b: Picture) => byText(a.title, b.title);
/** Paintings and artists without a year always come last. */
const byYear = (a: number | null, b: number | null, direction: 1 | -1) =>
  a === b ? 0 : a === null ? 1 : b === null ? -1 : (a - b) * direction;

export const PAINTING_FILTERS: Filter<Picture>[] = [
  { name: "artist", label: "Artist", any: "All artists", read: ({ artist, artistSlug }) => ({ value: artistSlug ?? "unknown", label: artist }) },
  { name: "country", label: "Artist's country", any: "All countries", read: readCountry },
  { name: "period", label: "Painted", any: "Any time", read: ({ year }) => periodOf(year), order: [...PERIODS, UNKNOWN_YEAR].map(({ value }) => value) },
];
export const PAINTING_SORTS: Sort<Picture>[] = [
  { value: "title", label: "Title, A to Z", compare: byTitle },
  { value: "artist", label: "Artist, A to Z", compare: (a, b) => byText(a.artist, b.artist) || byYear(a.year, b.year, 1) || byTitle(a, b) },
  { value: "oldest", label: "Oldest first", compare: (a, b) => byYear(a.year, b.year, 1) || byTitle(a, b) },
  { value: "newest", label: "Newest first", compare: (a, b) => byYear(a.year, b.year, -1) || byTitle(a, b) },
];

const byName = (a: ListedArtist, b: ListedArtist) => byText(a.name, b.name);
export const ARTIST_FILTERS: Filter<ListedArtist>[] = [
  { name: "country", label: "Country", any: "All countries", read: readCountry },
  {
    name: "era", label: "Era", any: "All artists", order: ["historical", "living"],
    read: ({ living }) => (living ? { value: "living", label: "Living artists" } : { value: "historical", label: "Historical artists" }),
  },
];
export const ARTIST_SORTS: Sort<ListedArtist>[] = [
  { value: "name", label: "Name, A to Z", compare: byName },
  { value: "born", label: "Earliest born first", compare: (a, b) => byYear(a.birthYear, b.birthYear, 1) || byName(a, b) },
  { value: "paintings", label: "Most paintings first", compare: (a, b) => b.paintings - a.paintings || byName(a, b) },
];

/** Keeps only what these lists understand, so a broken address still shows a list. */
export function readAsked<T>(query: URLSearchParams, filters: Filter<T>[], sorts: Sort<T>[]): Asked {
  const asked: Asked = {};
  for (const { name } of filters) {
    const value = query.get(name);
    if (value) asked[name] = value;
  }
  const sort = query.get("sort");
  if (sort && sort !== sorts[0].value && sorts.some(({ value }) => value === sort)) asked.sort = sort;
  return asked;
}

const matching = <T>(items: T[], asked: Asked, filters: Filter<T>[], except?: string) =>
  items.filter((item) => filters.every(({ name, read }) => name === except || !asked[name] || read(item).value === asked[name]));

export function choose<T>(items: T[], asked: Asked, filters: Filter<T>[], sorts: Sort<T>[]) {
  const sort = sorts.find(({ value }) => value === asked.sort) ?? sorts[0];
  return matching(items, asked, filters).sort(sort.compare);
}

/** The choices of one filter, with how many items each would show together with the other filters. */
export function choicesOf<T>(items: T[], asked: Asked, filters: Filter<T>[], filter: Filter<T>) {
  const found = new Map<string, Choice & { count: number }>();
  for (const item of matching(items, asked, filters, filter.name)) {
    const choice = filter.read(item);
    const known = found.get(choice.value);
    if (known) known.count += 1;
    else found.set(choice.value, { value: choice.value, label: choice.label, count: 1 });
  }
  const chosen = asked[filter.name];
  if (chosen && !found.has(chosen)) found.set(chosen, { value: chosen, label: labelOf(items, filter, chosen), count: 0 });
  const place = ({ value }: Choice) => filter.order?.indexOf(value) ?? (value === "unknown" ? 1 : 0);
  return [...found.values()].sort((a, b) => place(a) - place(b) || byText(a.label, b.label));
}

export function labelOf<T>(items: T[], filter: Filter<T>, value: string) {
  for (const item of items) {
    const choice = filter.read(item);
    if (choice.value === value) return choice.label;
  }
  return value;
}

/** The address with some values changed. Null or an empty value takes one out. Everything else in it stays. */
export function withQuery(search: string, changes: Record<string, string | null>) {
  const query = new URLSearchParams(search);
  for (const [name, value] of Object.entries(changes)) {
    if (value) query.set(name, value);
    else query.delete(name);
  }
  const text = query.toString();
  return text ? `?${text}` : "";
}

/** The picture before or after this one. The last leads to the first. */
export function stepFrom(ids: string[], id: string, by: 1 | -1) {
  const index = ids.indexOf(id);
  return index < 0 ? id : ids[(index + by + ids.length) % ids.length];
}

/** The set of one painting's own page: this painting with its other views, then the rest by the artist. */
export function paintingSet(pictures: Picture[], id: string, images: string[]): Picture[] {
  return pictures.flatMap((picture) => (picture.id !== id ? [picture] : [
    { ...picture, href: null },
    ...images.slice(1).map((image, index) => ({ ...picture, id: `${id}-${index + 2}`, title: `${picture.title} (view ${index + 2})`, image, full: image, href: null })),
  ]));
}

/** A search result. Those from artist pages bring their picture along, and painting records hold their own fields. */
export function pictureOfHit(hit: Record<string, unknown>): Picture {
  if (hit.picture) return { ...(hit.picture as Picture), title: String(hit.title) };
  const text = (name: string) => (typeof hit[name] === "string" ? (hit[name] as string) : "");
  const image = (hit.images as string[] | undefined)?.[0] ?? (text("image") || null);
  return {
    id: String(hit.id), title: text("title"), year: typeof hit.year === "number" ? hit.year : null, artist: text("artistName"), artistSlug: null,
    image, full: image, href: `/paintings/${text("slug")}`, credit: null, creditLine: "", note: text("description"), flag: null,
  };
}
