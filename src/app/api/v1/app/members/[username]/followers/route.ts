import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk } from "@/lib/app-api";
import { getAppUserId } from "@/lib/app-auth";
import { findMemberByUsername, followingIdsFor, serializeMemberSummary } from "@/lib/community";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;
    const member = await findMemberByUsername(decodeURIComponent(username));
    if (!member?.username) {
      return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
    }

    const viewerId = await getAppUserId(req);
    const rows = await db.communityFollow.findMany({
      where: { followingId: member.id },
      orderBy: { createdAt: "desc" },
      take: 80,
      include: {
        follower: {
          select: { id: true, name: true, username: true, image: true, bio: true },
        },
      },
    });
    const followSet = await followingIdsFor(
      viewerId,
      rows.map((row) => row.follower.id)
    );

    return appOk(
      rows
        .filter((row) => row.follower.username)
        .map((row) =>
          serializeMemberSummary(row.follower, {
            youFollow: followSet.has(row.follower.id),
            isSelf: viewerId === row.follower.id,
          })
        )
    );
  } catch (error) {
    console.error("[app/members followers]", error);
    return appError("FOLLOWERS_UNAVAILABLE", "Could not load followers.", 500);
  }
}
