import { NextRequest, NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { hideAuthorWorks, isCommunityAdmin } from "@/lib/moderation";

const ACTIONS = new Set(["dismiss", "hide_artwork", "delete_comment", "suspend_user"]);

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const session = await auth();
  if (!session?.user || !isCommunityAdmin(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json().catch(() => ({}));
  const action = typeof body.action === "string" ? body.action : "";
  const note = typeof body.note === "string" ? body.note.trim().slice(0, 500) : "";
  if (!ACTIONS.has(action)) {
    return NextResponse.json({ error: "Unknown action" }, { status: 400 });
  }

  const report = await db.communityReport.findUnique({ where: { id } });
  if (!report) return NextResponse.json({ error: "Report not found" }, { status: 404 });

  if (action === "hide_artwork") {
    if (!report.artworkId) {
      return NextResponse.json({ error: "This report is not about a painting." }, { status: 400 });
    }
    await db.communityArtwork.update({
      where: { id: report.artworkId },
      data: { status: "HIDDEN" },
    });
  }

  if (action === "delete_comment") {
    if (!report.commentId) {
      return NextResponse.json({ error: "This report is not about a comment." }, { status: 400 });
    }
    const comment = await db.communityComment.findUnique({
      where: { id: report.commentId },
      select: { id: true, artworkId: true },
    });
    if (comment) {
      await db.$transaction([
        db.communityComment.delete({ where: { id: comment.id } }),
        db.communityArtwork.update({
          where: { id: comment.artworkId },
          data: { commentCount: { decrement: 1 } },
        }),
      ]);
    }
  }

  if (action === "suspend_user") {
    const targetId = report.reportedUserId;
    if (!targetId) {
      return NextResponse.json({ error: "This report is not about a member." }, { status: 400 });
    }
    await db.user.update({
      where: { id: targetId },
      data: { suspendedAt: new Date() },
    });
    await hideAuthorWorks(targetId);
  }

  const updated = await db.communityReport.update({
    where: { id: report.id },
    data: {
      status: action === "dismiss" ? "DISMISSED" : "ACTIONED",
      reviewedById: session.user.id,
      reviewedAt: new Date(),
      resolution: `${action}${note ? `: ${note}` : ""}`,
    },
  });

  return NextResponse.json({ ok: true, report: updated });
}
