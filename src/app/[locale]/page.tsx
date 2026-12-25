import type { Metadata } from "next";
import { HomeScreen } from "@/components/home/HomeScreen";
import { PaintingStrip } from "@/components/home/PaintingStrip";
import { allPictures } from "@/lib/paintings";
import { pickForStrip } from "@/lib/strip";

export const metadata: Metadata = { alternates: { canonical: process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org" } };
export const dynamic = "force-dynamic";

const HOUR = 60 * 60 * 1000;

/** The search box matters most here, so the page still opens when the paintings cannot be read. */
async function stripPictures(locale: string) {
  try {
    return pickForStrip(await allPictures(locale), 32, Math.floor(Date.now() / HOUR));
  } catch (error) {
    console.error("[home] the paintings could not be read", error);
    return [];
  }
}

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  return <HomeScreen strip={<PaintingStrip pictures={await stripPictures((await params).locale)} />} />;
}
