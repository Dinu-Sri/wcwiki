import { db } from "@/lib/db";
import { appError } from "@/lib/app-api";

export const REPORT_REASONS = new Set([
  "spam",
  "not-watercolor",
  "inappropriate",
  "harassment",
  "hate",
  "sexual",
  "child-safety",
  "copyright",
  "other",
]);

export function isCommunityAdmin(role?: string | null) {
  return role === "COMMUNITY_ADMIN" || role === "SUPER_ADMIN";
}

export function isCmsAdmin(role?: string | null) {
  return role === "APPROVER" || role === "SUPER_ADMIN";
}

export async function blockedUserIdsFor(viewerId: string | null | undefined) {
  if (!viewerId) return new Set<string>();
  const rows = await db.communityBlock.findMany({
    where: { OR: [{ blockerId: viewerId }, { blockedId: viewerId }] },
    select: { blockerId: true, blockedId: true },
  });
  const ids = new Set<string>();
  for (const row of rows) {
    if (row.blockerId !== viewerId) ids.add(row.blockerId);
    if (row.blockedId !== viewerId) ids.add(row.blockedId);
  }
  return ids;
}

export function excludeBlockedAuthors(blockedIds: Set<string>) {
  if (!blockedIds.size) return {};
  return { authorId: { notIn: [...blockedIds] } };
}

export async function requireCommunityActive(
  userId: string,
  options?: { acceptTerms?: boolean; requireTerms?: boolean }
) {
  const user = await db.user.findUnique({
    where: { id: userId },
    select: { id: true, suspendedAt: true, acceptedTermsAt: true },
  });
  if (!user) return appError("UNAUTHORIZED", "Sign in to continue.", 401);
  if (user.suspendedAt) {
    return appError(
      "ACCOUNT_SUSPENDED",
      "This account is suspended for a community guidelines violation.",
      403
    );
  }
  if (options?.requireTerms && !user.acceptedTermsAt) {
    if (options.acceptTerms) {
      await db.user.update({
        where: { id: userId },
        data: { acceptedTermsAt: new Date() },
      });
    } else {
      return appError(
        "TERMS_REQUIRED",
        "Accept the Terms of Use and Community Guidelines before posting.",
        403
      );
    }
  }
  return user;
}

export async function blockMember(blockerId: string, blockedId: string) {
  if (blockerId === blockedId) {
    return appError("INVALID_BLOCK", "You cannot block yourself.", 400);
  }
  await db.$transaction([
    db.communityBlock.upsert({
      where: { blockerId_blockedId: { blockerId, blockedId } },
      create: { blockerId, blockedId },
      update: {},
    }),
    db.communityFollow.deleteMany({
      where: {
        OR: [
          { followerId: blockerId, followingId: blockedId },
          { followerId: blockedId, followingId: blockerId },
        ],
      },
    }),
  ]);
  return { blocked: true };
}

export async function unblockMember(blockerId: string, blockedId: string) {
  await db.communityBlock.deleteMany({
    where: { blockerId, blockedId },
  });
  return { blocked: false };
}

export async function hideAuthorWorks(authorId: string) {
  await db.communityArtwork.updateMany({
    where: { authorId, status: "PUBLISHED" },
    data: { status: "HIDDEN" },
  });
}
