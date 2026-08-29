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
  if (!rateLimit(`report:${auth.id}`, 20, 60 * 60 * 1000)) {
    return appError("RATE_LIMITED", "Too many reports this hour.", 429);
  }

  const { id } = await params;
  const artwork = await findPublicArtwork(id);
  if (!artwork) return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);

  try {
    const body = await req.json().catch(() => ({}));
    const reason = typeof body.reason === "string" ? body.reason.trim().toLowerCase() : "other";
    const details = typeof body.details === "string" ? body.details.trim().slice(0, 1000) || null : null;
    await db.communityReport.create({
      data: {
        userId: auth.id,
        artworkId: artwork.id,
        reportedUserId: artwork.authorId,
        targetType: "ARTWORK",
        reason: REPORT_REASONS.has(reason) ? reason : "other",
        details,
      },
    });
    return appOkPrivate({ reported: true });
  } catch (error) {
    console.error("[app/community report]", error);
    return appError("REPORT_FAILED", "Could not send the report.", 500);
  }
}
