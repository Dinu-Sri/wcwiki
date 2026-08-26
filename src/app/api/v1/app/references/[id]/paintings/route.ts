import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivatePaged, listPage, parseListParams } from "@/lib/app-api";
import { getAppUserId } from "@/lib/app-auth";
import {
  PUBLIC_ARTWORK_WHERE,
  artworkInclude,
  followingIdsFor,
  serializeCommunityArtwork,
} from "@/lib/community";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const reference = await db.paintingReference.findFirst({
      where: { status: "APPROVED", OR: [{ id }, { slug: id }] },
      select: { id: true, slug: true, title: true },
    });
    if (!reference) {
      return appError("REFERENCE_NOT_FOUND", "This painting reference was not found.", 404);
    }

    const { limit, offset } = parseListParams(req);
    const where = { ...PUBLIC_ARTWORK_WHERE, referenceId: reference.id };
    const [rows, total] = await Promise.all([
      db.communityArtwork.findMany({
        where,
        orderBy: [{ appreciateCount: "desc" }, { publishedAt: "desc" }],
        skip: offset,
        take: limit,
        include: artworkInclude,
      }),
      db.communityArtwork.count({ where }),
    ]);

    const userId = await getAppUserId(req);
    let appreciatedIds = new Set<string>();
    let followSet = new Set<string>();
    if (userId && rows.length) {
      const votes = await db.communityAppreciate.findMany({
        where: { userId, artworkId: { in: rows.map((row) => row.id) } },
        select: { artworkId: true },
      });
      appreciatedIds = new Set(votes.map((vote) => vote.artworkId));
      followSet = await followingIdsFor(
        userId,
        rows.map((row) => row.authorId)
      );
    }

    return appOkPrivatePaged(
      {
        reference: { id: reference.id, slug: reference.slug, title: reference.title },
        paintings: rows.map((row) =>
          serializeCommunityArtwork(row, {
            appreciated: appreciatedIds.has(row.id),
            youFollowAuthor: followSet.has(row.authorId),
            isSelf: userId === row.authorId,
          })
        ),
      },
      listPage(offset, limit, total)
    );
  } catch (error) {
    console.error("[app/references/:id/paintings]", error);
    return appError("SUBMISSIONS_UNAVAILABLE", "Could not load paintings of this reference.", 500);
  }
}
