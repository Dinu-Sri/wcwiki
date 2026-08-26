import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, publicAssetUrl } from "@/lib/app-api";
import { PUBLIC_ARTWORK_WHERE, artworkInclude, serializeCommunityArtwork } from "@/lib/community";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ username: string }> }
) {
  try {
    const { username } = await params;
    const handle = decodeURIComponent(username).replace(/^@/, "").trim().toLowerCase();
    if (!handle) return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);

    const user = await db.user.findFirst({
      where: { username: { equals: handle, mode: "insensitive" } },
      select: {
        id: true,
        name: true,
        username: true,
        image: true,
        bio: true,
        country: true,
        specializations: true,
        isArtist: true,
        artistVerified: true,
      },
    });
    if (!user || !user.username) {
      return appError("MEMBER_NOT_FOUND", "This member was not found.", 404);
    }

    const artworks = await db.communityArtwork.findMany({
      where: { ...PUBLIC_ARTWORK_WHERE, authorId: user.id },
      orderBy: { publishedAt: "desc" },
      take: 40,
      include: artworkInclude,
    });

    return appOk({
      id: user.id,
      name: user.name || "wcWIKI member",
      username: user.username,
      imageUrl: publicAssetUrl(user.image),
      bio: user.bio,
      country: user.country,
      specializations: user.specializations,
      isArtist: user.isArtist,
      artistVerified: user.artistVerified,
      worksCount: artworks.length,
      artworks: artworks.map((row) => serializeCommunityArtwork(row)),
    });
  } catch (error) {
    console.error("[app/members]", error);
    return appError("MEMBER_UNAVAILABLE", "Could not load this profile.", 500);
  }
}
