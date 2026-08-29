import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, publicAssetUrl } from "@/lib/app-api";
import { getAppUserId } from "@/lib/app-auth";
import {
  PUBLIC_ARTWORK_WHERE,
  artworkInclude,
  findMemberByUsername,
  serializeCommunityArtwork,
} from "@/lib/community";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;
    const user = await findMemberByUsername(decodeURIComponent(username));
    if (!user?.username) {
      return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
    }

    const viewerId = await getAppUserId(req);
    const blocked =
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
        take: 40,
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

    return appOk({
      id: user.id,
      name: user.name || "wcWIKI member",
      username: user.username,
      imageUrl: publicAssetUrl(user.image),
      bio: user.bio,
      country: user.country,
      specializations: user.specializations,
      isArtist: user.isArtist,
      artistVerified: user.artistVerified,
      worksCount: artworks.length,
      followersCount,
      followingCount,
      youFollow: Boolean(youFollow),
      youBlocked: Boolean(blocked),
      isSelf: viewerId === user.id,
      artworks: artworks.map((row) => serializeCommunityArtwork(row)),
    });
  } catch (error) {
    console.error("[app/members]", error);
    return appError("MEMBER_UNAVAILABLE", "Could not load this profile.", 500);
  }
}
