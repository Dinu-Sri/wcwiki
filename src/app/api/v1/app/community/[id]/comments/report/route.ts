import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { findPublicArtwork, rateLimit } from "@/lib/community";
import { REPORT_REASONS, requireCommunityActive } from "@/lib/moderation";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const active = await requireCommunityActive(auth.id);
  if (active instanceof Response) return active;
  if (!rateLimit(`report-comment:${auth.id}`, 20, 60 * 60 * 1000)) {
    return appError("RATE_LIMITED", "Too many reports this hour.", 429);
  }

  const { id } = await params;
  const artwork = await findPublicArtwork(id);
  if (!artwork) return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);

  const body = await req.json().catch(() => ({}));
  const commentId = typeof body.commentId === "string" ? body.commentId : "";
  const comment = await db.communityComment.findFirst({
    where: { id: commentId, artworkId: artwork.id },
    select: { id: true, userId: true },
  });
  if (!comment) return appError("COMMENT_NOT_FOUND", "That comment was not found.", 404);

  const reason = typeof body.reason === "string" ? body.reason.trim().toLowerCase() : "other";
  const details = typeof body.details === "string" ? body.details.trim().slice(0, 1000) || null : null;

  await db.communityReport.create({
    data: {
      userId: auth.id,
      artworkId: artwork.id,
      commentId: comment.id,
      reportedUserId: comment.userId,
      targetType: "COMMENT",
      reason: REPORT_REASONS.has(reason) ? reason : "other",
      details,
    },
  });
  return appOkPrivate({ reported: true });
}
