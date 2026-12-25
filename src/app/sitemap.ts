import type { MetadataRoute } from "next";
import { lastChange } from "@/lib/profiles/wording";
import { db } from "@/lib/db";
import { listedPaintings } from "@/lib/profiles/listed";

const locales = ["en", "zh", "ja", "ko", "es", "fr", "ru", "tr", "ta", "si"] as const;

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

  // Helper to build alternates for i18n
  function buildAlternates(path: string) {
    const languages: Record<string, string> = {};
    for (const locale of locales) {
      languages[locale] =
        locale === "en" ? `${baseUrl}${path}` : `${baseUrl}/${locale}${path}`;
    }
    languages["x-default"] = `${baseUrl}${path}`;
    return { languages };
  }

  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 1,
      alternates: buildAlternates("/"),
    },
    {
      url: `${baseUrl}/artists`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: buildAlternates("/artists"),
    },
    {
      url: `${baseUrl}/paintings`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: buildAlternates("/paintings"),
    },
    {
      url: `${baseUrl}/articles`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: buildAlternates("/articles"),
    },
    {
      url: `${baseUrl}/painting-references`,
      lastModified: new Date(),
      changeFrequency: "weekly",
      priority: 0.9,
      alternates: buildAlternates("/painting-references"),
    },
    {
      url: `${baseUrl}/community`,
      lastModified: new Date(),
      changeFrequency: "daily",
      priority: 0.8,
      alternates: buildAlternates("/community"),
    },
    {
      url: `${baseUrl}/about`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/contact`,
      lastModified: new Date(),
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/privacy`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
      lastModified: new Date(),
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  try {
  // Pictures that search engines may show. Credited ones by living artists are ours to discuss, not to offer.
  const images = (urls: (string | null | undefined)[]) => {
    const found = urls.flatMap((url) => (url ? [(url.startsWith("http") ? url : `${baseUrl}${url}`).replace(/&/g, "&amp;")] : []));
    return found.length ? { images: found } : {};
  };
  const listed = await listedPaintings();
  const picturesOf = new Map<string, typeof listed>();
  for (const painting of listed) {
    if (!painting.credit) picturesOf.set(painting.artistSlug, [...(picturesOf.get(painting.artistSlug) ?? []), painting]);
  }

  // Artist pages
  const artists = await db.artist.findMany({
    select: { slug: true, updatedAt: true, connectedUserId: true, profile: { select: { publishedAt: true, artistPartAt: true } } },
  });
  const artistPages: MetadataRoute.Sitemap = artists.map((artist) => ({
    url: `${baseUrl}/artists/${artist.slug}`,
    lastModified: artist.profile?.publishedAt ? lastChange(artist.profile.publishedAt, artist.connectedUserId ? artist.profile.artistPartAt : null) : artist.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
    ...images((picturesOf.get(artist.slug) ?? []).map((painting) => painting.full)),
    // Published profiles are written in English only for now, so every language points to one page.
    ...(!artist.profile?.publishedAt && { alternates: buildAlternates(`/artists/${artist.slug}`) }),
  }));

  // The paintings of each artist
  const withPaintings = new Set([
    ...listed.map((painting) => painting.artistSlug),
    ...(await db.artist.findMany({ where: { paintings: { some: {} } }, select: { slug: true } })).map((artist) => artist.slug),
  ]);
  const collectionPages: MetadataRoute.Sitemap = artistPages.flatMap((page, index) => (withPaintings.has(artists[index].slug)
    ? [{ url: `${baseUrl}/artists/${artists[index].slug}/paintings`, lastModified: page.lastModified, changeFrequency: "weekly" as const, priority: 0.6 }] : []));

  // Painting pages
  const paintings = await db.painting.findMany({
    select: { slug: true, updatedAt: true, images: true },
  });
  const paintingPages: MetadataRoute.Sitemap = paintings.map((painting) => ({
    url: `${baseUrl}/paintings/${painting.slug}`,
    lastModified: painting.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.8,
    ...images(painting.images),
    alternates: buildAlternates(`/paintings/${painting.slug}`),
  }));

  // Approved article pages
  const articles = await db.article.findMany({
    where: { status: "APPROVED" },
    select: { slug: true, updatedAt: true, coverImage: true },
  });
  const articlePages: MetadataRoute.Sitemap = articles.map((article) => ({
    url: `${baseUrl}/articles/${article.slug}`,
    lastModified: article.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.7,
    ...images([article.coverImage]),
    alternates: buildAlternates(`/articles/${article.slug}`),
  }));

  // Approved painting reference pages
  const references = await db.paintingReference.findMany({
    where: { status: "APPROVED" },
    select: { slug: true, updatedAt: true, previewUrl: true },
  });
  const referencePages: MetadataRoute.Sitemap = references.map((reference) => ({
    url: `${baseUrl}/painting-references/${reference.slug}`,
    lastModified: reference.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.7,
    ...images([reference.previewUrl]),
    alternates: buildAlternates(`/painting-references/${reference.slug}`),
  }));

  const community = await db.communityArtwork.findMany({
    where: { status: "PUBLISHED", visibility: "PUBLIC" },
    select: { slug: true, updatedAt: true, imageUrl: true },
  });
  const communityPages: MetadataRoute.Sitemap = community.map((artwork) => ({
    url: `${baseUrl}/community/${artwork.slug}`,
    lastModified: artwork.updatedAt,
    changeFrequency: "weekly" as const,
    priority: 0.6,
    ...images([artwork.imageUrl]),
    alternates: buildAlternates(`/community/${artwork.slug}`),
  }));

  return [...staticPages, ...artistPages, ...collectionPages, ...paintingPages, ...articlePages, ...referencePages, ...communityPages];
  } catch {
    // DB not available at build time — return static pages only
    return staticPages;
  }
}
