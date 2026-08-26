import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { serializeMemberSummary } from "@/lib/community";

export async function GET(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  try {
    const rows = await db.communityFollow.findMany({
      where: { followerId: auth.id },
      orderBy: { createdAt: "desc" },
      include: {
        following: {
          select: { id: true, name: true, username: true, image: true, bio: true },
        },
      },
    });
    return appOkPrivate(
      rows
        .filter((row) => row.following.username)
        .map((row) => serializeMemberSummary(row.following))
    );
  } catch (error) {
    console.error("[app/me/following]", error);
    return appError("FOLLOWING_UNAVAILABLE", "Could not load who you follow.", 500);
  }
}
