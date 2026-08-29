import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { findMemberByUsername, rateLimit } from "@/lib/community";
import { REPORT_REASONS, requireCommunityActive } from "@/lib/moderation";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const active = await requireCommunityActive(auth.id);
  if (active instanceof Response) return active;
  if (!rateLimit(`report-user:${auth.id}`, 20, 60 * 60 * 1000)) {
    return appError("RATE_LIMITED", "Too many reports this hour.", 429);
  }

  const { username } = await params;
  const member = await findMemberByUsername(decodeURIComponent(username));
  if (!member) return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
  if (member.id === auth.id) {
    return appError("INVALID_REPORT", "You cannot report yourself.", 400);
  }

  const body = await req.json().catch(() => ({}));
  const reason = typeof body.reason === "string" ? body.reason.trim().toLowerCase() : "other";
  const details = typeof body.details === "string" ? body.details.trim().slice(0, 1000) || null : null;

  await db.communityReport.create({
    data: {
      userId: auth.id,
      reportedUserId: member.id,
      targetType: "USER",
      reason: REPORT_REASONS.has(reason) ? reason : "other",
      details,
    },
  });
  return appOkPrivate({ reported: true });
}
