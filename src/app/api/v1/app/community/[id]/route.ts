import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, appOkPrivate } from "@/lib/app-api";
import { getAppUserId, requireAppUser } from "@/lib/app-auth";
import { findOwnedOrPublicArtwork, serializeCommunityArtwork } from "@/lib/community";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const userId = await getAppUserId(req);
    const artwork = await findOwnedOrPublicArtwork(id, userId);
    if (!artwork) {
      return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);
    }

    let appreciated = false;
    let saved = false;
    let youFollowAuthor = false;
    if (userId) {
      const [appreciate, save, follow] = await Promise.all([
        db.communityAppreciate.findUnique({
          where: { userId_artworkId: { userId, artworkId: artwork.id } },
          select: { id: true },
        }),
        db.communitySave.findUnique({
          where: { userId_artworkId: { userId, artworkId: artwork.id } },
          select: { id: true },
        }),
        userId !== artwork.authorId
          ? db.communityFollow.findUnique({
              where: {
                followerId_followingId: { followerId: userId, followingId: artwork.authorId },
              },
              select: { id: true },
            })
          : Promise.resolve(null),
      ]);
      appreciated = Boolean(appreciate);
      saved = Boolean(save);
      youFollowAuthor = Boolean(follow);
    }

    return appOk(
      serializeCommunityArtwork(artwork, {
        appreciated,
        saved,
        youFollowAuthor,
        isSelf: userId === artwork.authorId,
      })
    );
  } catch (error) {
    console.error("[app/community id]", error);
    return appError("ARTWORK_UNAVAILABLE", "Could not load this painting.", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const artwork = await findOwnedOrPublicArtwork(id, auth.id);
  if (!artwork) return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);
  if (artwork.authorId !== auth.id) {
    return appError("FORBIDDEN", "Only the painter who uploaded this can delete it.", 403);
  }

  await db.communityArtwork.delete({ where: { id: artwork.id } });
  return appOkPrivate({ deleted: true });
}
