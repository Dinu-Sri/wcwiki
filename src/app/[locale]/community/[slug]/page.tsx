import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { findOwnedOrPublicArtwork, serializeCommunityArtwork } from "@/lib/community";
import { jsonLdHtml } from "@/lib/safe-text";
import { generateBreadcrumbSchema, generateCommunityArtworkSchema } from "@/lib/schema";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CommunityActions } from "@/components/community/CommunityActions";
import { FollowButton } from "@/components/community/FollowButton";
import { CommentThread } from "@/components/community/CommentThread";
import { SafetyMenu } from "@/components/community/SafetyMenu";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

type Props = { params: Promise<{ slug: string }> };

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const artwork = await findOwnedOrPublicArtwork(slug);
  if (!artwork) return { title: "Painting not found" };
  return {
    title: artwork.title,
    description: artwork.note?.slice(0, 160) || `${artwork.title} by ${artwork.author.name}`,
    alternates: { canonical: `${baseUrl}/community/${artwork.slug}` },
    openGraph: {
      title: artwork.title,
      images: artwork.imageUrl ? [artwork.imageUrl.startsWith("http") ? artwork.imageUrl : `${baseUrl}${artwork.imageUrl}`] : [],
    },
  };
}

export default async function CommunityArtworkPage({ params }: Props) {
  const { slug } = await params;
  const session = await auth();
  const artwork = await findOwnedOrPublicArtwork(slug, session?.user?.id);
  if (!artwork) notFound();

  let appreciated = false;
  let saved = false;
  if (session?.user?.id) {
    const [appreciate, save] = await Promise.all([
      db.communityAppreciate.findUnique({
        where: { userId_artworkId: { userId: session.user.id, artworkId: artwork.id } },
        select: { id: true },
      }),
      db.communitySave.findUnique({
        where: { userId_artworkId: { userId: session.user.id, artworkId: artwork.id } },
        select: { id: true },
      }),
    ]);
    appreciated = Boolean(appreciate);
    saved = Boolean(save);
  }

  const youFollowAuthor =
    session?.user?.id && session.user.id !== artwork.authorId
      ? Boolean(
          await db.communityFollow.findUnique({
            where: {
              followerId_followingId: {
                followerId: session.user.id,
                followingId: artwork.authorId,
              },
            },
            select: { id: true },
          })
        )
      : false;

  const item = serializeCommunityArtwork(artwork, {
    appreciated,
    saved,
    youFollowAuthor,
    isSelf: session?.user?.id === artwork.authorId,
  });
  const image = item.imageUrl || item.thumbnailUrl;

  return (
    <>
      {[
        generateCommunityArtworkSchema(artwork, baseUrl),
        generateBreadcrumbSchema(baseUrl, [
          { name: "Home", url: "/" }, { name: "Community", url: "/community" }, { name: artwork.title, url: `/community/${artwork.slug}` },
        ]),
      ].map((schema, index) => <script key={index} type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(schema) }} />)}
      <Header />
      <main className="flex-1 max-w-3xl mx-auto w-full px-3 sm:px-4 py-6 sm:py-8">
        <nav className="text-xs text-muted mb-4 flex items-center gap-1.5">
          <Link href="/community" className="hover:text-primary">
            Community
          </Link>
          <span>&gt;</span>
          <span className="text-foreground">{item.title}</span>
        </nav>

        <div className="mb-4 flex items-center gap-3">
          {item.author.username ? (
            <Link href={`/members/${item.author.username}`} className="flex min-w-0 flex-1 items-center gap-3">
              {item.author.imageUrl ? (
                // eslint-disable-next-line @next/next/no-img-element
                <img src={item.author.imageUrl} alt="" className="h-12 w-12 rounded-full object-cover" />
              ) : (
                <span className="flex h-12 w-12 items-center justify-center rounded-full bg-primary/10 text-primary">
                  {item.author.name[0]}
                </span>
              )}
              <span>
                <span className="block font-semibold text-foreground">{item.author.name}</span>
                <span className="text-sm text-muted">@{item.author.username}</span>
              </span>
            </Link>
          ) : (
            <p className="flex-1 font-semibold">{item.author.name}</p>
          )}
          <FollowButton
            username={item.author.username}
            initialYouFollow={item.author.youFollow}
            isSelf={item.author.isSelf}
            signedIn={Boolean(session?.user?.id)}
            callbackUrl={`/community/${item.slug}`}
          />
        </div>

        {image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={image}
            alt={item.title}
            className="mb-5 w-full rounded-2xl border border-border bg-accent object-contain max-h-[80vh]"
          />
        ) : null}

        <h1 className="text-3xl font-bold text-foreground mb-2">{item.title}</h1>
        {item.note ? <p className="text-muted leading-relaxed mb-5 whitespace-pre-line">{item.note}</p> : null}

        {item.reference ? (
          <Link
            href={`/painting-references/${item.reference.slug}`}
            className="mb-6 block rounded-xl border border-border bg-card p-4 hover:border-primary/30"
          >
            <p className="text-xs text-primary mb-1">Painting reference</p>
            <p className="font-medium">{item.reference.title}</p>
          </Link>
        ) : null}

        <div className="mb-5">
          <Link
            href={`/studio/${item.slug}`}
            className="inline-flex rounded-xl bg-primary px-4 py-2.5 text-sm font-medium text-white hover:bg-primary/90"
          >
            Open in Studio
          </Link>
        </div>
        <CommunityActions
          slug={item.slug}
          initialAppreciated={item.appreciated}
          initialSaved={item.saved}
          initialCount={item.appreciateCount}
          isOwner={item.author.isSelf}
        />
        {item.author.username ? (
          <div className="mt-3">
            <SafetyMenu username={item.author.username} isSelf={item.author.isSelf} />
          </div>
        ) : null}
        <CommentThread
          slug={item.slug}
          signedIn={Boolean(session?.user?.id)}
          viewerId={session?.user?.id}
        />
      </main>
      <Footer />
    </>
  );
}
