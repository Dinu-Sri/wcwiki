import { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { PublishForm } from "@/components/community/PublishForm";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Share a painting",
  description: "Publish a finished watercolor to the wcWIKI community. It appears on the website and in the app.",
};

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function CommunityPublishPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const referenceKey = getParam(params.reference);
  const lockedReference = referenceKey
    ? await db.paintingReference.findFirst({
        where: {
          status: "APPROVED",
          OR: [{ slug: referenceKey }, { id: referenceKey }],
        },
        select: { slug: true, title: true },
      })
    : null;

  return (
    <>
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-8">
        <nav className="text-xs text-muted mb-4 flex items-center gap-1.5">
          <Link href="/community" className="hover:text-primary">
            Community
          </Link>
          {lockedReference ? (
            <>
              <span>&gt;</span>
              <Link
                href={`/painting-references/${lockedReference.slug}`}
                className="hover:text-primary truncate max-w-[12rem]"
              >
                {lockedReference.title}
              </Link>
            </>
          ) : null}
          <span>&gt;</span>
          <span className="text-foreground">Share</span>
        </nav>
        <h1 className="text-2xl sm:text-3xl font-bold mb-2">
          {lockedReference
            ? `Share your painting of ${lockedReference.title}`
            : "Share your painting"}
        </h1>
        <p className="text-sm text-muted mb-8 max-w-xl">
          {lockedReference
            ? "Upload a photo of the finished watercolor. We resize it, keep it with this reference, and the community can vote it to the top of the page."
            : "Publish a finished watercolor. Studio studies stay private until you choose to share. The same post shows in the Android app on this account."}
        </p>
        <PublishForm lockedReference={lockedReference} />
      </main>
      <Footer />
    </>
  );
}
