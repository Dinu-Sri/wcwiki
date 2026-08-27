import { Metadata } from "next";
import { notFound } from "next/navigation";
import { db } from "@/lib/db";
import { findOwnedOrPublicArtwork } from "@/lib/community";
import { publicAssetUrl } from "@/lib/app-api";
import { StudioWorkspace } from "@/components/studio/StudioWorkspace";

export const dynamic = "force-dynamic";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  return { title: `Studio · ${slug}` };
}

export default async function StudioPage({ params }: Props) {
  const { slug } = await params;

  const reference = await db.paintingReference.findFirst({
    where: { slug, status: "APPROVED" },
    select: { title: true, slug: true, previewUrl: true, fullImageUrl: true },
  });

  if (reference) {
    const imageUrl = publicAssetUrl(reference.fullImageUrl || reference.previewUrl);
    if (!imageUrl) notFound();
    return (
      <StudioWorkspace
        title={reference.title}
        imageUrl={imageUrl}
        backHref={`/painting-references/${reference.slug}`}
        backLabel="Reference"
        referenceSlug={reference.slug}
      />
    );
  }

  const artwork = await findOwnedOrPublicArtwork(slug);
  if (!artwork) notFound();
  const imageUrl = publicAssetUrl(artwork.imageUrl);
  if (!imageUrl) notFound();

  return (
    <StudioWorkspace
      title={artwork.title}
      imageUrl={imageUrl}
      backHref={`/community/${artwork.slug}`}
      backLabel="Painting"
    />
  );
}
