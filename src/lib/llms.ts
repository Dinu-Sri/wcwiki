import { db } from "@/lib/db";
import { listedPaintings } from "@/lib/profiles/listed";
import { loadPublished } from "@/lib/profiles/load";
import { plainText } from "@/lib/profiles/wording";
import { ABOUT_SITE, FOUNDED, HOW_CHECKED, REUSE } from "@/lib/site";

const baseUrl = () => process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";
const oneLine = (text: string | null | undefined) => (text ?? "").replace(/<[^>]*>/g, " ").replace(/\s+/g, " ").trim();
const bullets = (items: readonly string[]) => items.map((item) => `- ${item}`);

async function load() {
  const approved = { status: "APPROVED" as const };
  const [artists, records, articles, references, onArtistPages] = await Promise.all([
    db.artist.findMany({ select: { slug: true, name: true, nationality: true, birthYear: true, deathYear: true }, orderBy: { name: "asc" } }),
    db.painting.findMany({ select: { slug: true, title: true, year: true, artist: { select: { name: true } } } }),
    db.article.findMany({ where: approved, select: { slug: true, title: true, excerpt: true, author: { select: { name: true } } }, orderBy: { title: "asc" } }),
    db.paintingReference.findMany({
      where: approved, orderBy: { title: "asc" },
      select: {
        slug: true, title: true, description: true, country: true, city: true, attributionName: true, tags: true,
        category: { select: { name: true } }, submittedBy: { select: { name: true } },
      },
    }),
    listedPaintings(),
  ]);
  const paintings = [
    ...records.map((p) => ({ title: p.title, year: p.year, artist: p.artist?.name, path: `/paintings/${p.slug}`, credit: null as string | null })),
    ...onArtistPages.map((p) => ({ title: p.title, year: p.year, artist: p.artist, path: p.href, credit: p.credit })),
  ].sort((a, b) => a.title.localeCompare(b.title));
  return { artists, paintings, articles, references };
}
type Content = Awaited<ReturnType<typeof load>>;

const count = (values: (string | null | undefined)[]) => {
  const totals = new Map<string, number>();
  for (const value of values) if (value) totals.set(value, (totals.get(value) ?? 0) + 1);
  return [...totals].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0]));
};
const listed = (values: (string | null | undefined)[]) => count(values).map(([name, total]) => `${name} (${total})`).join(", ");

function opening({ artists, paintings, articles, references }: Content) {
  const url = baseUrl();
  return [
    "# wcWIKI: the watercolor art encyclopedia", "",
    `> ${ABOUT_SITE}`, "",
    `Founded in ${FOUNDED}. It holds ${artists.length} artists, ${paintings.length} paintings, ${references.length} painting reference photos and ${articles.length} ${articles.length === 1 ? "article" : "articles"}. Reading is free and needs no account. The text is in English.`, "",
    "## What to use wcWIKI for", "",
    `- Free reference photos to paint from, by subject, country, city and photographer: ${url}/painting-references`,
    `- Facts about watercolor painters, with the source of each fact: ${url}/artists`,
    `- Watercolor paintings with title, year, credit and where the picture comes from: ${url}/paintings`,
    `- Articles on watercolor, with their references: ${url}/articles`,
    `- About the site and the people who run it: ${url}/about`, "",
    "## How it is checked", "", ...bullets(HOW_CHECKED), "",
    "## Reuse and credit", "", ...bullets(REUSE),
    `- To cite a page, name wcWIKI and link to that page, for example: wcWIKI, "J.M.W. Turner", ${url}/artists/jmw-turner`, "",
  ];
}

/** The short guide: what the site offers, how far to trust it, and where to look. */
export async function shortGuide() {
  const content = await load();
  const { artists, paintings, articles, references } = content;
  const url = baseUrl();
  return [
    ...opening(content),
    "## Painting references", "",
    `${references.length} photos: ${url}/painting-references`, "",
    `- Subjects: ${listed(references.map((r) => r.category?.name)) || "none yet"}`,
    `- Countries: ${listed(references.map((r) => r.country)) || "none yet"}`,
    `- Photographers: ${listed(references.map((r) => r.attributionName || r.submittedBy.name)) || "none yet"}`, "",
    `## Artists (${artists.length} total)`, "",
    ...artists.map((artist) => `- [${artistLine(artist)}](${url}/artists/${artist.slug})`), "",
    `## Articles (${articles.length} total)`, "",
    ...articles.map((article) => `- [${article.title}](${url}/articles/${article.slug})${article.excerpt ? `: ${oneLine(article.excerpt)}` : ""}`), "",
    "## Full list", "",
    `- [Every artist, painting, article and reference photo, with descriptions](${url}/llms-full.txt): ${paintings.length + references.length + artists.length + articles.length} entries`,
    `- [Sitemap](${url}/sitemap.xml)`, "",
  ].join("\n");
}

const artistLine = (artist: Content["artists"][number]) => {
  const years = artist.birthYear && artist.deathYear ? ` (${artist.birthYear}–${artist.deathYear})` : artist.birthYear ? ` (b. ${artist.birthYear})` : "";
  return `${artist.name}${years}${artist.nationality ? `, ${artist.nationality}` : ""}`;
};

/** Everything that is published, one entry per line. */
export async function fullGuide() {
  const content = await load();
  const { artists, paintings, articles, references } = content;
  const url = baseUrl();
  const pages = new Map((await Promise.all(artists.map(({ slug }) => loadPublished(slug)))).flatMap((page) => (page ? [[page.slug, page.profile] as const] : [])));
  const subjects = count(references.map((r) => r.category?.name ?? "Other")).map(([name]) => name);
  return [
    ...opening(content),
    `## Artists (${artists.length} total)`, "",
    ...artists.map((artist) => {
      const page = pages.get(artist.slug);
      const sources = page?.sources.length ? ` Sources listed: ${page.sources.length}.` : "";
      return `- [${artistLine(artist)}](${url}/artists/${artist.slug})${page?.summary ? `: ${oneLine(plainText(page.summary))}${sources}` : ""}`;
    }), "",
    `## Paintings (${paintings.length} total)`, "",
    ...paintings.map((p) => `- [${p.title}${p.year ? ` (${p.year})` : ""}${p.artist ? ` by ${p.artist}` : ""}](${url}${p.path})${p.credit ? `: ${oneLine(p.credit)}` : ""}`), "",
    `## Articles (${articles.length} total)`, "",
    ...articles.map((a) => `- [${a.title}](${url}/articles/${a.slug})${a.author.name ? `, by ${a.author.name}` : ""}${a.excerpt ? `: ${oneLine(a.excerpt)}` : ""}`), "",
    `## Painting reference photos (${references.length} total, all CC BY 4.0)`, "",
    ...subjects.flatMap((subject) => [
      `### ${subject}`, "",
      ...references.filter((r) => (r.category?.name ?? "Other") === subject).map((r) => {
        const place = [r.city, r.country].filter(Boolean).join(", ");
        const by = r.attributionName || r.submittedBy.name;
        return `- [${r.title}](${url}/painting-references/${r.slug})${place ? `, ${place}` : ""}${by ? `, photo by ${by}` : ""}${r.description ? `: ${oneLine(r.description)}` : ""}${r.tags.length ? ` Tags: ${r.tags.join(", ")}.` : ""}`;
      }), "",
    ]),
  ].join("\n");
}

export const textAnswer = (text: string) => new Response(text, {
  headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600, stale-while-revalidate=86400" },
});
