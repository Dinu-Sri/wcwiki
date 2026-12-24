import type { Metadata } from "next";
import { notFound, redirect } from "next/navigation";
import { ArtistProfilePage } from "@/components/artist-profile/ArtistProfilePage";
import { auth } from "@/lib/auth";
import { isReviewer } from "@/lib/content-visibility";
import { loadPreview } from "@/lib/profiles/load";
import { Refusal } from "@/lib/profiles/staff";

export const dynamic = "force-dynamic";
export const metadata: Metadata = { title: "Preview", robots: { index: false, follow: false } };

// Outside /admin so that staff see the page at its real width, without the admin menu.
export default async function ArtistPreviewPage({ params }: { params: Promise<{ id: string }> }) {
  const user = (await auth())?.user;
  if (!user) redirect("/auth/login");
  if (!isReviewer(user)) redirect("/dashboard?error=forbidden");
  const page = await loadPreview((await params).id).catch((error) => {
    if (error instanceof Refusal) notFound();
    throw error;
  });
  return <ArtistProfilePage page={page} preview />;
}
