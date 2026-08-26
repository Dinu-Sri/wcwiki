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
      where: { followingId: auth.id },
      orderBy: { createdAt: "desc" },
      include: {
        follower: {
          select: { id: true, name: true, username: true, image: true, bio: true },
        },
      },
    });
    return appOkPrivate(
      rows
        .filter((row) => row.follower.username)
        .map((row) => serializeMemberSummary(row.follower))
    );
  } catch (error) {
    console.error("[app/me/followers]", error);
    return appError("FOLLOWERS_UNAVAILABLE", "Could not load followers.", 500);
  }
}
