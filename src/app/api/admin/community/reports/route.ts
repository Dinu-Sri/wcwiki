import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { auth } from "@/lib/auth";
import { isCommunityAdmin } from "@/lib/moderation";

export async function GET() {
  const session = await auth();
  if (!session?.user || !isCommunityAdmin(session.user.role)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const reports = await db.communityReport.findMany({
    orderBy: { createdAt: "desc" },
    take: 200,
    include: {
      user: { select: { id: true, name: true, username: true, email: true } },
      reportedUser: { select: { id: true, name: true, username: true, email: true, suspendedAt: true } },
      artwork: { select: { id: true, slug: true, title: true, status: true, imageUrl: true } },
      comment: { select: { id: true, body: true } },
      reviewedBy: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json({ reports });
}
