import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { findMemberByUsername, notifyUser, rateLimit } from "@/lib/community";
import { blockedUserIdsFor, requireCommunityActive } from "@/lib/moderation";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const active = await requireCommunityActive(auth.id);
  if (active instanceof Response) return active;
  if (!rateLimit(`follow:${auth.id}`, 60, 60 * 60 * 1000)) {
    return appError("RATE_LIMITED", "Too many follow changes this hour.", 429);
  }

  const { username } = await params;
  const member = await findMemberByUsername(decodeURIComponent(username));
  if (!member?.username) {
    return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
  }
  if (member.id === auth.id) {
    return appError("CANNOT_FOLLOW_SELF", "You cannot follow yourself.", 400);
  }
  const blocked = await blockedUserIdsFor(auth.id);
  if (blocked.has(member.id)) {
    return appError("BLOCKED", "You cannot follow a member you have blocked, or who has blocked you.", 403);
  }

  const already = await db.communityFollow.findUnique({
    where: {
      followerId_followingId: { followerId: auth.id, followingId: member.id },
    },
    select: { id: true },
  });
  if (!already) {
    await db.communityFollow.create({
      data: { followerId: auth.id, followingId: member.id },
    });
    const follower = await db.user.findUnique({
      where: { id: auth.id },
      select: { name: true, username: true },
    });
    await notifyUser({
      userId: member.id,
      type: "COMMUNITY_FOLLOW",
      message: `${follower?.name || "A wcWIKI member"} followed you`,
      link: follower?.username ? `/members/${follower.username}` : "/community",
    }).catch((error) => console.error("[follow notify]", error));
  }

  const followersCount = await db.communityFollow.count({ where: { followingId: member.id } });
  return appOkPrivate({ youFollow: true, followersCount });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  const { username } = await params;
  const member = await findMemberByUsername(decodeURIComponent(username));
  if (!member?.username) {
    return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
  }

  await db.communityFollow.deleteMany({
    where: { followerId: auth.id, followingId: member.id },
  });

  const followersCount = await db.communityFollow.count({ where: { followingId: member.id } });
  return appOkPrivate({ youFollow: false, followersCount });
}
