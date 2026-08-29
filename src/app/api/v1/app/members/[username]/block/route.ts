import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { findMemberByUsername } from "@/lib/community";
import { blockMember, requireCommunityActive, unblockMember } from "@/lib/moderation";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const active = await requireCommunityActive(auth.id);
  if (active instanceof Response) return active;

  const { username } = await params;
  const member = await findMemberByUsername(decodeURIComponent(username));
  if (!member) return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
  const result = await blockMember(auth.id, member.id);
  if (result instanceof Response) return result;
  return appOkPrivate(result);
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const { username } = await params;
  const member = await findMemberByUsername(decodeURIComponent(username));
  if (!member) return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
  return appOkPrivate(await unblockMember(auth.id, member.id));
}

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const { username } = await params;
  const member = await findMemberByUsername(decodeURIComponent(username));
  if (!member) return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
  const row = await db.communityBlock.findUnique({
    where: { blockerId_blockedId: { blockerId: auth.id, blockedId: member.id } },
    select: { id: true },
  });
  return appOkPrivate({ blocked: Boolean(row) });
}
