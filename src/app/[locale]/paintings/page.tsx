import { jsonLdHtml } from "@/lib/safe-text";
import { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { listedPaintings } from "@/lib/profiles/listed";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  generateItemListSchema,
  generateBreadcrumbSchema,
} from "@/lib/schema";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

export const metadata: Metadata = {
  title: "Watercolor Paintings Gallery",
  description:
    "Browse watercolor paintings — from classic masterworks to contemporary watercolor art. Explore mediums, techniques, and artist collections.",
  alternates: {
    canonical: `${baseUrl}/paintings`,
  },
  openGraph: {
    title: "Watercolor Paintings Gallery",
    description: "Browse watercolor paintings — from classic masterworks to contemporary watercolor art.",
    url: `${baseUrl}/paintings`,
    type: "website",
  },
};

export default async function PaintingsPage({ params }: { params: Promise<{ locale: string }> }) {
  const { locale } = await params;

  const paintings = await db.painting.findMany({
    orderBy: { title: "asc" },
    include: { artist: true },
  });

  // Overlay translations for non-English locales
  if (locale && locale !== "en" && paintings.length > 0) {
    const translations = await db.translation.findMany({
      where: {
        entityType: "PAINTING",
        entityId: { in: paintings.map((p) => p.id) },
        locale,
        field: { in: ["title", "description"] },
        status: "APPROVED",
      },
    });
    const byEntity = new Map<string, Record<string, string>>();
    for (const t of translations) {
      if (!byEntity.has(t.entityId)) byEntity.set(t.entityId, {});
      byEntity.get(t.entityId)![t.field] = t.value;
    }
    for (const painting of paintings) {
      const overrides = byEntity.get(painting.id);
      if (overrides) {
        if (overrides.title) (painting as Record<string, unknown>).title = overrides.title;
        if (overrides.description) (painting as Record<string, unknown>).description = overrides.description;
      }
    }
  }

  const items = [
    ...paintings.map((p) => ({
      id: p.id, href: `/paintings/${p.slug}`, title: p.title, artist: p.artist.name, year: p.year, image: p.images[0] ?? null, credit: null,
    })),
    ...(await listedPaintings()),
  ].sort((a, b) => a.title.localeCompare(b.title));

  const itemListLd = generateItemListSchema(
    // We may show a credited painting small, not offer its image to search engines.
    items.map((item) => ({ url: item.href, name: item.title, image: item.credit ? null : item.image })),
    baseUrl,
    "Watercolor Paintings"
  );
  const breadcrumbLd = generateBreadcrumbSchema(baseUrl, [
    { name: "Home", url: "/" },
    { name: "Paintings", url: "/paintings" },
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
        {/* Breadcrumb */}
        <nav className="text-xs text-muted mb-4 sm:mb-6 flex items-center gap-1.5">
          <Link href="/" className="hover:text-primary transition-colors">
            Home
          </Link>
          <span>›</span>
          <span className="text-foreground">Paintings</span>
        </nav>

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
          Watercolor Paintings
        </h1>
        <p className="text-sm sm:text-base text-muted mb-6 sm:mb-8">
          {items.length} paintings in the collection
        </p>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3">
          {items.map((painting) => {
            const thumb = painting.image;
            return (
              <Link
                key={painting.id}
                href={painting.href}
                className="group block rounded-xl overflow-hidden bg-card border border-border hover:border-primary/30 hover:shadow-lg transition-all duration-200"
              >
                <div className="aspect-square bg-accent overflow-hidden">
                  {thumb ? (
                    <img
                      src={thumb}
                      alt={painting.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      loading="lazy"
                    />
                  ) : (
                    <div className="w-full h-full flex items-center justify-center bg-gradient-to-br from-warm-light to-accent">
                      <svg
                        className="w-10 h-10 text-warm/30"
                        fill="none"
                        stroke="currentColor"
                        viewBox="0 0 24 24"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          strokeWidth={1}
                          d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z"
                        />
                      </svg>
                    </div>
                  )}
                </div>
                <div className="px-2 py-2">
                  <h3 className="text-xs font-medium text-foreground truncate">
                    {painting.title}
                  </h3>
                  <p className="text-xs text-muted truncate">
                    {painting.artist}
                    {painting.year ? ` · ${painting.year}` : ""}
                  </p>
                  {painting.credit ? <p className="text-[11px] leading-snug text-muted line-clamp-2">{painting.credit}</p> : null}
                </div>
              </Link>
            );
          })}
        </div>
      </main>
      <Footer />
    </>
  );
}
