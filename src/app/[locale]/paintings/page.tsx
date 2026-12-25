import { jsonLdHtml } from "@/lib/safe-text";
import { Metadata } from "next";
import { allPictures } from "@/lib/paintings";
import { Crumbs } from "@/components/browse/Crumbs";
import { PaintingBrowser } from "@/components/browse/PaintingBrowser";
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

  const items = (await allPictures(locale)).sort((a, b) => a.title.localeCompare(b.title));

  const itemListLd = generateItemListSchema(
    // We may show a credited painting, not offer its image to search engines.
    items.map((item) => ({ url: item.href!, name: item.title, image: item.credit ? null : item.image })),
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
        <Crumbs path={[]} here="Paintings" />

        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-5">
          Watercolor Paintings
        </h1>
        <PaintingBrowser pictures={items} />
      </main>
      <Footer />
    </>
  );
}
