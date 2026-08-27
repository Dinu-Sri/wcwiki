import { Metadata } from "next";
import Link from "next/link";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import {
  PUBLIC_ARTWORK_WHERE,
  artworkInclude,
  followingIdsFor,
  serializeCommunityArtwork,
} from "@/lib/community";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CommunityMasonry } from "@/components/community/CommunityMasonry";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

export const metadata: Metadata = {
  title: "Community Watercolor Paintings",
  description:
    "Finished watercolors shared by wcWIKI members. The same paintings appear in the Android app.",
  alternates: { canonical: `${baseUrl}/community` },
};

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export default async function CommunityPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const params = await searchParams;
  const tab = getParam(params.tab) || "recent";
  const session = await auth();
  const viewerId = session?.user?.id || null;

  const followingLocked = tab === "following" && !viewerId;
  const artworks = followingLocked
    ? []
    : await db.communityArtwork.findMany({
        where:
          tab === "following" && viewerId
            ? {
                ...PUBLIC_ARTWORK_WHERE,
                author: { followers: { some: { followerId: viewerId } } },
              }
            : tab === "featured"
              ? { ...PUBLIC_ARTWORK_WHERE, featured: true }
              : PUBLIC_ARTWORK_WHERE,
        orderBy: { publishedAt: "desc" },
        take: 48,
        include: artworkInclude,
      });

  const appreciatedRows =
    viewerId && artworks.length
      ? await db.communityAppreciate.findMany({
          where: { userId: viewerId, artworkId: { in: artworks.map((row) => row.id) } },
          select: { artworkId: true },
        })
      : [];
  const appreciatedIds = new Set(appreciatedRows.map((row) => row.artworkId));
  const followSet = await followingIdsFor(
    viewerId,
    artworks.map((row) => row.authorId)
  );
  const items = artworks.map((row) =>
    serializeCommunityArtwork(row, {
      appreciated: appreciatedIds.has(row.id),
      youFollowAuthor: followSet.has(row.authorId),
      isSelf: viewerId === row.authorId,
    })
  );
  const tabs = [
    { id: "recent", label: "Recent" },
    { id: "featured", label: "Featured" },
    { id: "following", label: "Following" },
  ] as const;

  return (
    <>
      <Header />
      <main className="flex-1 max-w-6xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-8">
        <div className="mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground mb-2">Community</h1>
            <p className="text-sm sm:text-base text-muted max-w-2xl">
              Paintings published by members. What you share here is the same work on the wcWIKI app.
            </p>
          </div>
          <Link
            href="/community/publish"
            className="inline-flex w-fit items-center rounded-xl bg-primary px-4 py-2 text-sm font-medium text-white hover:bg-primary/90"
          >
            Share a painting
          </Link>
        </div>

        <div className="mb-6 flex gap-2 rounded-xl bg-accent p-1 w-fit">
          {tabs.map((item) => (
            <Link
              key={item.id}
              href={item.id === "recent" ? "/community" : `/community?tab=${item.id}`}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                tab === item.id ? "bg-card font-medium text-foreground shadow-sm" : "text-muted"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {tab === "following" && !viewerId ? (
          <div className="rounded-2xl border border-border bg-card px-5 py-8">
            <h2 className="font-semibold text-foreground mb-1">Sign in to follow painters</h2>
            <p className="text-sm text-muted mb-4">
              Follow members whose watercolors you like. Their new work will appear here — never
              fake accounts.
            </p>
            <Link
              href={`/auth/login?callbackUrl=${encodeURIComponent("/community?tab=following")}`}
              className="text-sm text-primary hover:underline"
            >
              Sign in
            </Link>
          </div>
        ) : tab === "following" && items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card px-5 py-8">
            <h2 className="font-semibold text-foreground mb-1">You are not following anyone yet</h2>
            <p className="text-sm text-muted mb-4">
              Open a painting, follow the artist, and their new work will land in this feed.
            </p>
            <Link href="/community" className="text-sm text-primary hover:underline">
              Browse recent paintings
            </Link>
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-border bg-card px-5 py-8">
            <h2 className="font-semibold text-foreground mb-1">
              {tab === "featured" ? "Nothing featured yet" : "Be the first to share"}
            </h2>
            <p className="text-sm text-muted mb-4">
              Encyclopedia catalog paintings stay in Paintings. Community is only member-published work.
            </p>
            <Link href="/community/publish" className="text-sm text-primary hover:underline">
              Share a painting
            </Link>
          </div>
        ) : (
          <CommunityMasonry
            artworks={items}
            signedIn={Boolean(viewerId)}
            callbackUrl={tab === "recent" ? "/community" : `/community?tab=${tab}`}
          />
        )}
      </main>
      <Footer />
    </>
  );
}
