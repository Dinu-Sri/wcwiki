import type { MetadataRoute } from "next";
import { lastChange } from "@/lib/profiles/wording";
import { db } from "@/lib/db";
import { listedPaintings } from "@/lib/profiles/listed";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

  // The other languages show the English page and name it as the original, so only that one is listed.
  // Static pages
  const staticPages: MetadataRoute.Sitemap = [
    {
      url: baseUrl,
      changeFrequency: "daily",
      priority: 1,
    },
    {
      url: `${baseUrl}/artists`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/paintings`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/articles`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/painting-references`,
      changeFrequency: "weekly",
      priority: 0.9,
    },
    {
      url: `${baseUrl}/community`,
      changeFrequency: "daily",
      priority: 0.8,
    },
    {
      url: `${baseUrl}/about`,
      changeFrequency: "monthly",
      priority: 0.5,
    },
    {
      url: `${baseUrl}/contact`,
      changeFrequency: "monthly",
      priority: 0.4,
    },
    {
      url: `${baseUrl}/privacy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${baseUrl}/terms`,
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
  }));

  return [...staticPages, ...artistPages, ...collectionPages, ...paintingPages, ...articlePages, ...referencePages, ...communityPages];
  } catch {
    // DB not available at build time — return static pages only
    return staticPages;
  }
}
