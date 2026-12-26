import type { Metadata } from "next";
import { PictureSet } from "@/components/browse/PictureSet";
import { HomeScreen } from "@/components/home/HomeScreen";
import { homeData } from "@/lib/home";
import { ABOUT_SITE, TAGLINE } from "@/lib/site";

const url = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

export const metadata: Metadata = {
  description: ABOUT_SITE,
  alternates: { canonical: url },
  openGraph: { title: `wcWIKI: ${TAGLINE}`, description: ABOUT_SITE, url, type: "website", siteName: "wcWIKI" },
};
export const dynamic = "force-dynamic";

export default async function Home({ params }: { params: Promise<{ locale: string }> }) {
  const data = await homeData((await params).locale);
  return (
    <PictureSet pictures={data.strip} label="Paintings on wcWIKI">
      <HomeScreen {...data} />
    </PictureSet>
  );
}
