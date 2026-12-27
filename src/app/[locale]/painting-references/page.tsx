import { jsonLdHtml } from "@/lib/safe-text";
import { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { listedReferenceInclude, toListedReference } from "@/lib/reference-browse";
import { Crumbs } from "@/components/browse/Crumbs";
import { ReferenceBrowser } from "@/components/references/ReferenceBrowser";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import {
  generateBreadcrumbSchema,
  generateCollectionPageSchema,
  generateItemListSchema,
} from "@/lib/schema";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

export const metadata: Metadata = {
  title: "Painting References for Watercolor Artists",
  description:
    "Browse approved painting reference photos for watercolor artists. Find landscapes, flowers, portraits, skies, textures, and more with contributor attribution.",
  alternates: {
    canonical: `${baseUrl}/painting-references`,
  },
  openGraph: {
    title: "Painting References for Watercolor Artists",
    description:
      "Approved painting reference photos for watercolor artists, published with clear contributor attribution.",
    url: `${baseUrl}/painting-references`,
    type: "website",
  },
};

export default async function PaintingReferencesPage() {
  const photos = (await db.paintingReference.findMany({
    where: { status: "APPROVED" }, orderBy: { createdAt: "desc" }, take: 5000, include: listedReferenceInclude,
  })).map(toListedReference);

  const itemEntries = photos.slice(0, 100).map(({ slug, title, image }) => ({ url: `/painting-references/${slug}`, name: title, image }));
  const itemListLd = generateItemListSchema(
    itemEntries,
    baseUrl,
    "Painting References"
  );
  const collectionLd = generateCollectionPageSchema({
    name: "Painting References",
    description:
      "Approved painting reference photos for watercolor artists.",
    url: `${baseUrl}/painting-references`,
    baseUrl,
    items: itemEntries,
  });
  const breadcrumbLd = generateBreadcrumbSchema(baseUrl, [
    { name: "Home", url: "/" },
    { name: "Painting References", url: "/painting-references" },
  ]);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(itemListLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(collectionLd) }}
      />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: jsonLdHtml(breadcrumbLd) }}
      />
      <Header />
      <main className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-8">
        <Crumbs path={[]} here="Painting References" />

        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between mb-6">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">
              Painting References
            </h1>
            <p className="text-sm sm:text-base text-muted max-w-2xl">
              Approved reference photos for watercolor artists, shared by the community with clear attribution.
            </p>
          </div>
          <Link
            href="/painting-references/upload"
            className="inline-flex w-fit items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
          >
            Donate Painting References
          </Link>
        </div>

        {photos.length === 0 ? (
          <div className="rounded-xl border border-border bg-surface px-6 py-12 text-center">
            <h2 className="text-lg font-semibold text-foreground">
              No painting references yet
            </h2>
            <p className="mt-2 text-sm text-muted">
              Approved images will appear here after review.
            </p>
            <Link
              href="/painting-references/upload"
              className="mt-4 inline-flex rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
            >
              Submit the First Reference
            </Link>
          </div>
        ) : (
          <ReferenceBrowser photos={photos} />
        )}
      </main>
      <Footer />
    </>
  );
}
