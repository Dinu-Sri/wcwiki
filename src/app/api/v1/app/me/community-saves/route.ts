import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { PUBLIC_ARTWORK_WHERE, artworkInclude, serializeCommunityArtwork } from "@/lib/community";

export async function GET(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  try {
    const saves = await db.communitySave.findMany({
      where: {
        userId: auth.id,
        artwork: PUBLIC_ARTWORK_WHERE,
      },
      orderBy: { createdAt: "desc" },
      include: { artwork: { include: artworkInclude } },
    });
    return appOkPrivate(saves.map((save) => serializeCommunityArtwork(save.artwork)));
  } catch (error) {
    console.error("[app/me/community-saves]", error);
    return appError("SAVES_UNAVAILABLE", "Could not load saved paintings.", 500);
  }
}
