import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { findPublicArtwork } from "@/lib/community";

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const artwork = await findPublicArtwork(id);
  if (!artwork) return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);

  const existing = await db.communityAppreciate.findUnique({
    where: { userId_artworkId: { userId: auth.id, artworkId: artwork.id } },
  });
  if (!existing) {
    await db.$transaction([
      db.communityAppreciate.create({
        data: { userId: auth.id, artworkId: artwork.id },
      }),
      db.communityArtwork.update({
        where: { id: artwork.id },
        data: { appreciateCount: { increment: 1 } },
      }),
    ]);
  }

  const next = await db.communityArtwork.findUnique({
    where: { id: artwork.id },
    select: { appreciateCount: true },
  });
  return appOkPrivate({ appreciated: true, appreciateCount: next?.appreciateCount ?? artwork.appreciateCount + 1 });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const { id } = await params;
  const artwork = await findPublicArtwork(id);
  if (!artwork) return appError("ARTWORK_NOT_FOUND", "This painting was not found.", 404);

  const existing = await db.communityAppreciate.findUnique({
    where: { userId_artworkId: { userId: auth.id, artworkId: artwork.id } },
  });
  if (existing) {
    await db.$transaction([
      db.communityAppreciate.delete({ where: { id: existing.id } }),
      db.communityArtwork.update({
        where: { id: artwork.id },
        data: { appreciateCount: { decrement: 1 } },
      }),
    ]);
  }

  const next = await db.communityArtwork.findUnique({
    where: { id: artwork.id },
    select: { appreciateCount: true },
  });
  return appOkPrivate({
    appreciated: false,
    appreciateCount: Math.max(0, next?.appreciateCount ?? artwork.appreciateCount - 1),
  });
}
