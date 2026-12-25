import { jsonLdHtml } from "@/lib/safe-text";
import { Metadata } from "next";
import { db } from "@/lib/db";
import { withPictures } from "@/lib/profiles/listed";
import type { ListedArtist } from "@/lib/browse";
import { ArtistBrowser } from "@/components/browse/ArtistBrowser";
import { Crumbs } from "@/components/browse/Crumbs";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  generateItemListSchema,
  generateBreadcrumbSchema,
} from "@/lib/schema";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

export const metadata: Metadata = {
  title: "Watercolor Artists Directory",
  description:
    "Browse watercolor artists from around the world — from classic masters to contemporary creators. Explore biographies, paintings, and art styles.",
  alternates: {
    canonical: `${baseUrl}/artists`,
  },
  openGraph: {
    title: "Watercolor Artists Directory",
    description: "Browse watercolor artists from around the world — from classic masters to contemporary creators.",
    url: `${baseUrl}/artists`,
    type: "website",
  },
};

export default async function ArtistsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  const artists = await withPictures(await db.artist.findMany({
    orderBy: { name: "asc" },
    include: {
      _count: { select: { paintings: true } },
    },
  }));

  // Overlay translations for non-English locales
  if (locale && locale !== "en" && artists.length > 0) {
    const translations = await db.translation.findMany({
      where: {
        entityType: "ARTIST",
        entityId: { in: artists.map((a) => a.id) },
        locale,
        field: { in: ["name", "bio"] },
        status: "APPROVED",
      },
    });
    const byEntity = new Map<string, Record<string, string>>();
    for (const t of translations) {
      if (!byEntity.has(t.entityId)) byEntity.set(t.entityId, {});
      byEntity.get(t.entityId)![t.field] = t.value;
    }
    for (const artist of artists) {
      const overrides = byEntity.get(artist.id);
      if (overrides) {
        if (overrides.name) (artist as Record<string, unknown>).name = overrides.name;
        if (overrides.bio) (artist as Record<string, unknown>).bio = overrides.bio;
      }
    }
  }

  // Search engines get only the photos that are free to reuse.
  const itemListLd = generateItemListSchema(
    artists.map((a) => ({
      url: `/artists/${a.slug}`,
      name: a.name,
      image: a.image,
    })),
    baseUrl,
    "Watercolor Artists"
  );
  const breadcrumbLd = generateBreadcrumbSchema(baseUrl, [
    { name: "Home", url: "/" },
    { name: "Artists", url: "/artists" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(itemListLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbLd) }}
      />
      <Header />
      <main className="flex-1 max-w-5xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-8">
        <Crumbs path={[]} here="Artists" />

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-5">
          Watercolor Artists
        </h1>
        <ArtistBrowser artists={artists.map((artist): ListedArtist => ({
          id: artist.id, name: artist.name, slug: artist.slug, photo: artist.photo, flag: artist.flag, nationality: artist.nationality,
          birthYear: artist.birthYear, deathYear: artist.deathYear, styles: artist.styles,
          paintings: artist._count.paintings + artist.pagePaintings,
          // Staff say so on the artist's page. For the older records, a year of death does.
          living: artist.kind ? artist.kind === "LIVING" : !artist.deathYear,
        }))} />
      </main>
      <Footer />
    </>
  );
}
