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

  const existing = await db.communitySave.findUnique({
    where: { userId_artworkId: { userId: auth.id, artworkId: artwork.id } },
  });
  if (!existing) {
    await db.$transaction([
      db.communitySave.create({
        data: { userId: auth.id, artworkId: artwork.id },
      }),
      db.communityArtwork.update({
        where: { id: artwork.id },
        data: { saveCount: { increment: 1 } },
      }),
    ]);
  }

  return appOkPrivate({ saved: true });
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

  const existing = await db.communitySave.findUnique({
    where: { userId_artworkId: { userId: auth.id, artworkId: artwork.id } },
  });
  if (existing) {
    await db.$transaction([
      db.communitySave.delete({ where: { id: existing.id } }),
      db.communityArtwork.update({
        where: { id: artwork.id },
        data: { saveCount: { decrement: 1 } },
      }),
    ]);
  }

  return appOkPrivate({ saved: false });
}
