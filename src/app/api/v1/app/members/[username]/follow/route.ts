import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { findMemberByUsername, rateLimit } from "@/lib/community";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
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

  await db.communityFollow.upsert({
    where: {
      followerId_followingId: { followerId: auth.id, followingId: member.id },
    },
    update: {},
    create: { followerId: auth.id, followingId: member.id },
  });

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
