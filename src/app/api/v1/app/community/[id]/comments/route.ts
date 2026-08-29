import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, appOkPrivate } from "@/lib/app-api";
import { getAppUserId, requireAppUser } from "@/lib/app-auth";
import {
  findPublicArtwork,
  notifyUser,
  rateLimit,
  serializeComment,
} from "@/lib/community";
import { blockedUserIdsFor, requireCommunityActive } from "@/lib/moderation";

const commentInclude = {
  user: { select: { id: true, name: true, username: true, image: true } },
} as const;

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const artwork = await findPublicArtwork(id);
    if (!artwork) return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);

    const viewerId = await getAppUserId(req);
    const blockedIds = await blockedUserIdsFor(viewerId);
    const rows = await db.communityComment.findMany({
      where: {
        artworkId: artwork.id,
        ...(blockedIds.size ? { userId: { notIn: [...blockedIds] } } : {}),
      },
      orderBy: { createdAt: "asc" },
      take: 80,
      include: commentInclude,
    });
    return appOk(rows.map(serializeComment));
  } catch (error) {
    console.error("[app/community comments GET]", error);
    return appError("COMMENTS_UNAVAILABLE", "Could not load comments.", 500);
  }
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const bodyPreview = await req.clone().json().catch(() => ({}));
  const active = await requireCommunityActive(auth.id, {
    requireTerms: true,
    acceptTerms: Boolean(bodyPreview?.acceptTerms),
  });
  if (active instanceof Response) return active;
  if (!rateLimit(`comment:${auth.id}`, 40, 60 * 60 * 1000)) {
    return appError("RATE_LIMITED", "Too many comments this hour.", 429);
  }

  const { id } = await params;
  const artwork = await findPublicArtwork(id);
  if (!artwork) return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);

  try {
    const body = await req.json();
    const text = typeof body.body === "string" ? body.body.trim().slice(0, 1000) : "";
    if (!text) return appError("INVALID_COMMENT", "Write a comment first.", 400);

    const created = await db.$transaction(async (tx) => {
      const row = await tx.communityComment.create({
        data: { userId: auth.id, artworkId: artwork.id, body: text },
        include: commentInclude,
      });
      await tx.communityArtwork.update({
        where: { id: artwork.id },
        data: { commentCount: { increment: 1 } },
      });
      return row;
    });

    if (artwork.authorId !== auth.id) {
      const commenter = created.user.name || "Someone";
      await notifyUser({
        userId: artwork.authorId,
        type: "COMMUNITY_COMMENT",
        message: `${commenter} commented on “${artwork.title}”`,
        link: `/community/${artwork.slug}`,
      }).catch((error) => console.error("[comment notify]", error));
    }

    return appOkPrivate(serializeComment(created), 201);
  } catch (error) {
    console.error("[app/community comments POST]", error);
    return appError("COMMENT_FAILED", "Could not post the comment.", 500);
  }
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const commentId = req.nextUrl.searchParams.get("commentId");
  if (!commentId) return appError("INVALID_COMMENT", "Missing comment.", 400);

  const artwork = await findPublicArtwork(id);
  if (!artwork) return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);

  const comment = await db.communityComment.findFirst({
    where: { id: commentId, artworkId: artwork.id },
  });
  if (!comment) return appError("COMMENT_NOT_FOUND", "That comment was not found.", 404);
  if (comment.userId !== auth.id && artwork.authorId !== auth.id) {
    return appError("FORBIDDEN", "You cannot remove this comment.", 403);
  }

  await db.$transaction([
    db.communityComment.delete({ where: { id: comment.id } }),
    db.communityArtwork.update({
      where: { id: artwork.id },
      data: { commentCount: { decrement: 1 } },
    }),
  ]);
  return appOkPrivate({ deleted: true });
}
