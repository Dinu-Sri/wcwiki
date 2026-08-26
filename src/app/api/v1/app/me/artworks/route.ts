import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { artworkInclude, serializeCommunityArtwork } from "@/lib/community";

export async function GET(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  try {
    const rows = await db.communityArtwork.findMany({
      where: { authorId: auth.id, status: { not: "HIDDEN" } },
      orderBy: { publishedAt: "desc" },
      include: artworkInclude,
    });
    return appOkPrivate(rows.map((row) => serializeCommunityArtwork(row)));
  } catch (error) {
    console.error("[app/me/artworks]", error);
    return appError("ARTWORKS_UNAVAILABLE", "Could not load your paintings.", 500);
  }
}
