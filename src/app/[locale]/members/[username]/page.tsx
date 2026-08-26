import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { PUBLIC_ARTWORK_WHERE, artworkInclude, serializeCommunityArtwork } from "@/lib/community";
import { publicAssetUrl } from "@/lib/app-api";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CommunityCard } from "@/components/community/CommunityCard";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

type Props = { params: Promise<{ username: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const handle = decodeURIComponent(username).replace(/^@/, "");
  return {
    title: `@${handle} on wcWIKI`,
    alternates: { canonical: `${baseUrl}/members/${handle}` },
  };
}

export default async function MemberPage({ params }: Props) {
  const { username } = await params;
  const handle = decodeURIComponent(username).replace(/^@/, "").trim();
  const user = await db.user.findFirst({
    where: { username: { equals: handle, mode: "insensitive" } },
    select: {
      id: true,
      name: true,
      username: true,
      image: true,
      bio: true,
      country: true,
      specializations: true,
      website: true,
    },
  });
  if (!user?.username) notFound();

  const artworks = await db.communityArtwork.findMany({
    where: { ...PUBLIC_ARTWORK_WHERE, authorId: user.id },
    orderBy: { publishedAt: "desc" },
    take: 48,
    include: artworkInclude,
  });
  const items = artworks.map((row) => serializeCommunityArtwork(row));
  const image = publicAssetUrl(user.image);

  return (
    <>
      <Header />
      <main className="flex-1 max-w-4xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-8">
        <div className="mb-8 flex items-start gap-5">
          <div className="h-20 w-20 overflow-hidden rounded-full bg-accent border border-border shrink-0">
            {image ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={image} alt="" className="h-full w-full object-cover" />
            ) : (
              <div className="flex h-full w-full items-center justify-center text-2xl text-muted">
                {user.name?.[0] || "?"}
              </div>
            )}
          </div>
          <div>
            <h1 className="text-2xl font-bold">{user.name || "wcWIKI member"}</h1>
            <p className="text-muted">@{user.username}</p>
            {user.country ? <p className="text-sm text-muted mt-1">{user.country}</p> : null}
            {user.specializations.length > 0 ? (
              <p className="text-sm text-primary mt-1">{user.specializations.join(" · ")}</p>
            ) : null}
            {user.website ? (
              <a href={user.website} className="text-sm text-primary hover:underline mt-1 inline-block">
                Website
              </a>
            ) : null}
          </div>
        </div>

        {user.bio ? <p className="mb-8 max-w-2xl leading-relaxed text-muted whitespace-pre-line">{user.bio}</p> : null}

        <h2 className="text-lg font-semibold mb-1">Works</h2>
        <p className="text-xs text-muted mb-4">
          {items.length} public {items.length === 1 ? "painting" : "paintings"} · same list as the app
        </p>

        {items.length === 0 ? (
          <p className="rounded-xl border border-border bg-card px-4 py-6 text-sm text-muted">
            This member has not published a watercolor yet.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-5 sm:grid-cols-2">
            {items.map((artwork) => (
              <CommunityCard key={artwork.id} artwork={artwork} />
            ))}
          </div>
        )}

        <p className="mt-8 text-xs text-muted">
          Encyclopedia artist pages are separate. This is a living member profile.{" "}
          <Link href="/artists" className="text-primary hover:underline">
            Browse encyclopedia artists
          </Link>
        </p>
      </main>
      <Footer />
    </>
  );
}
