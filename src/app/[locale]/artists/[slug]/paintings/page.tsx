import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Crumbs } from "@/components/browse/Crumbs";
import { PaintingBrowser } from "@/components/browse/PaintingBrowser";
import { Footer } from "@/components/layout/Footer";
import { Header } from "@/components/layout/Header";
import { db } from "@/lib/db";
import { allPictures } from "@/lib/paintings";
import { jsonLdHtml } from "@/lib/safe-text";
import { generateArtistPaintingsSchema, generateBreadcrumbSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ locale: string; slug: string }> };
const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";
const findArtist = (slug: string) => db.artist.findUnique({ where: { slug }, select: { id: true, name: true, slug: true } });

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const artist = await findArtist((await params).slug);
  if (!artist) return { title: "Artist Not Found" };
  const title = `Paintings by ${artist.name}`;
  const description = `See the paintings by ${artist.name} on wcWIKI side by side, with dates, credits and notes.`;
  const url = `${baseUrl}/artists/${artist.slug}/paintings`;
  return { title, description, alternates: { canonical: url }, openGraph: { title, description, url, type: "website" } };
}

export default async function ArtistPaintingsPage({ params }: Props) {
  const { locale, slug } = await params;
  const artist = await findArtist(slug);
  const pictures = artist ? await allPictures(locale, artist.id) : [];
  if (!artist || !pictures.length) notFound();

  const schemas = [
    generateArtistPaintingsSchema(artist, pictures, baseUrl),
    generateBreadcrumbSchema(baseUrl, [
      { name: "Home", url: "/" }, { name: "Artists", url: "/artists" },
      { name: artist.name, url: `/artists/${slug}` }, { name: "Paintings", url: `/artists/${slug}/paintings` },
    ]),
  ];
  return (
    <>
      {schemas.map((schema, index) => <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(schema) }} />)}
      <Header />
      <main className="flex-1 max-w-5xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-8">
        <Crumbs path={[["Artists", "/artists"], [artist.name, `/artists/${slug}`]]} here="Paintings" />
        <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-5">Paintings by {artist.name}</h1>
        <PaintingBrowser pictures={pictures} artist={artist.name} />
      </main>
      <Footer />
    </>
  );
}
