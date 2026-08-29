import { Metadata } from "next";
import { notFound } from "next/navigation";
import Link from "next/link";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import {
  PUBLIC_ARTWORK_WHERE,
  artworkInclude,
  followingIdsFor,
  serializeCommunityArtwork,
  serializeMemberSummary,
} from "@/lib/community";
import { publicAssetUrl } from "@/lib/app-api";
import { Header } from "@/components/layout/Header";
import { Footer } from "@/components/layout/Footer";
import { CommunityMasonry } from "@/components/community/CommunityMasonry";
import { FollowButton } from "@/components/community/FollowButton";
import { SafetyMenu } from "@/components/community/SafetyMenu";
import { MemberList } from "@/components/community/MemberList";

export const dynamic = "force-dynamic";

const baseUrl = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

type Props = {
  params: Promise<{ username: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
};

function getParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] || "" : value || "";
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { username } = await params;
  const handle = decodeURIComponent(username).replace(/^@/, "");
  return {
    title: `@${handle} on wcWIKI`,
    alternates: { canonical: `${baseUrl}/members/${handle}` },
  };
}

export default async function MemberPage({ params, searchParams }: Props) {
  const { username } = await params;
  const tab = getParam((await searchParams).tab) || "works";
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

  const session = await auth();
  const viewerId = session?.user?.id || null;

  const youBlocked =
    viewerId && viewerId !== user.id
      ? await db.communityBlock.findUnique({
          where: { blockerId_blockedId: { blockerId: viewerId, blockedId: user.id } },
          select: { id: true },
        })
      : null;
  const [artworks, followersCount, followingCount, youFollow] = await Promise.all([
    db.communityArtwork.findMany({
      where: { ...PUBLIC_ARTWORK_WHERE, authorId: user.id },
      orderBy: { publishedAt: "desc" },
      take: 48,
      include: artworkInclude,
    }),
    db.communityFollow.count({ where: { followingId: user.id } }),
    db.communityFollow.count({ where: { followerId: user.id } }),
    viewerId && viewerId !== user.id
      ? db.communityFollow.findUnique({
          where: {
            followerId_followingId: { followerId: viewerId, followingId: user.id },
          },
          select: { id: true },
        })
      : Promise.resolve(null),
  ]);
  const items = artworks.map((row) => serializeCommunityArtwork(row));
  const image = publicAssetUrl(user.image);
  const isSelf = viewerId === user.id;

  const personSelect = { id: true, name: true, username: true, image: true, bio: true } as const;
  let peopleUsers: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
    bio: string | null;
  }[] = [];
  if (tab === "followers") {
    const rows = await db.communityFollow.findMany({
      where: { followingId: user.id },
      orderBy: { createdAt: "desc" },
      take: 80,
      include: { follower: { select: personSelect } },
    });
    peopleUsers = rows.map((row) => row.follower);
  } else if (tab === "following") {
    const rows = await db.communityFollow.findMany({
      where: { followerId: user.id },
      orderBy: { createdAt: "desc" },
      take: 80,
      include: { following: { select: personSelect } },
    });
    peopleUsers = rows.map((row) => row.following);
  }
  const followSet = await followingIdsFor(
    viewerId,
    peopleUsers.map((person) => person.id)
  );
  const memberRows = peopleUsers
    .filter((person) => person.username)
    .map((person) =>
      serializeMemberSummary(person, {
        youFollow: followSet.has(person.id),
        isSelf: viewerId === person.id,
      })
    );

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
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div>
                <h1 className="text-2xl font-bold">{user.name || "wcWIKI member"}</h1>
                <p className="text-muted">@{user.username}</p>
              </div>
              <div className="flex flex-col items-end gap-2">
                <FollowButton
                  username={user.username}
                  initialYouFollow={Boolean(youFollow)}
                  isSelf={isSelf}
                  signedIn={Boolean(viewerId)}
                  callbackUrl={`/members/${user.username}`}
                />
                <SafetyMenu
                  username={user.username}
                  youBlocked={Boolean(youBlocked)}
                  isSelf={isSelf}
                />
              </div>
            </div>
            {user.country ? <p className="text-sm text-muted mt-1">{user.country}</p> : null}
            {user.specializations.length > 0 ? (
              <p className="text-sm text-primary mt-1">{user.specializations.join(" · ")}</p>
            ) : null}
            {user.website ? (
              <a href={user.website} className="text-sm text-primary hover:underline mt-1 inline-block">
                Website
              </a>
            ) : null}
            <p className="mt-3 text-sm text-muted flex flex-wrap gap-x-3 gap-y-1">
              <Link href={`/members/${user.username}?tab=followers`} className="hover:text-primary">
                {followersCount} {followersCount === 1 ? "follower" : "followers"}
              </Link>
              <Link href={`/members/${user.username}?tab=following`} className="hover:text-primary">
                {followingCount} following
              </Link>
              <Link href={`/members/${user.username}`} className="hover:text-primary">
                {items.length} {items.length === 1 ? "work" : "works"}
              </Link>
            </p>
          </div>
        </div>

        {user.bio ? <p className="mb-8 max-w-2xl leading-relaxed text-muted whitespace-pre-line">{user.bio}</p> : null}

        <div className="mb-6 flex gap-2 rounded-xl bg-accent p-1 w-fit">
          {(
            [
              { id: "works", label: "Works" },
              { id: "followers", label: "Followers" },
              { id: "following", label: "Following" },
            ] as const
          ).map((item) => (
            <Link
              key={item.id}
              href={item.id === "works" ? `/members/${user.username}` : `/members/${user.username}?tab=${item.id}`}
              className={`rounded-lg px-3 py-1.5 text-sm ${
                tab === item.id ? "bg-card font-medium text-foreground shadow-sm" : "text-muted"
              }`}
            >
              {item.label}
            </Link>
          ))}
        </div>

        {tab === "followers" ? (
          <MemberList
            members={memberRows}
            signedIn={Boolean(viewerId)}
            callbackUrl={`/members/${user.username}?tab=followers`}
            empty="No followers yet."
          />
        ) : tab === "following" ? (
          <MemberList
            members={memberRows}
            signedIn={Boolean(viewerId)}
            callbackUrl={`/members/${user.username}?tab=following`}
            empty="Not following anyone yet."
          />
        ) : items.length === 0 ? (
          <p className="rounded-xl border border-border bg-card px-4 py-6 text-sm text-muted">
            This member has not published a watercolor yet.
          </p>
        ) : (
          <CommunityMasonry
            artworks={items}
            signedIn={Boolean(viewerId)}
            callbackUrl={`/members/${user.username}`}
          />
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
