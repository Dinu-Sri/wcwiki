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
      where: { followerId: member.id },
      orderBy: { createdAt: "desc" },
      take: 80,
      include: {
        following: {
          select: { id: true, name: true, username: true, image: true, bio: true },
        },
      },
    });
    const followSet = await followingIdsFor(
      viewerId,
      rows.map((row) => row.following.id)
    );

    return appOk(
      rows
        .filter((row) => row.following.username)
        .map((row) =>
          serializeMemberSummary(row.following, {
            youFollow: followSet.has(row.following.id),
            isSelf: viewerId === row.following.id,
          })
        )
    );
  } catch (error) {
    console.error("[app/members following]", error);
    return appError("FOLLOWING_UNAVAILABLE", "Could not load who they follow.", 500);
  }
}
