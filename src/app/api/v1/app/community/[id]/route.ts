import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk } from "@/lib/app-api";
import { getAppUserId } from "@/lib/app-auth";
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
    if (userId) {
      const [appreciate, save] = await Promise.all([
        db.communityAppreciate.findUnique({
          where: { userId_artworkId: { userId, artworkId: artwork.id } },
          select: { id: true },
        }),
        db.communitySave.findUnique({
          where: { userId_artworkId: { userId, artworkId: artwork.id } },
          select: { id: true },
        }),
      ]);
      appreciated = Boolean(appreciate);
      saved = Boolean(save);
    }

    return appOk(serializeCommunityArtwork(artwork, { appreciated, saved }));
  } catch (error) {
    console.error("[app/community id]", error);
    return appError("ARTWORK_UNAVAILABLE", "Could not load this painting.", 500);
  }
}
