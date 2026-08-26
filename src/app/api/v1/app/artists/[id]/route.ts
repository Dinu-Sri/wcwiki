import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, serializeArtist, serializePainting } from "@/lib/app-api";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const artist = await db.artist.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: {
        paintings: {
          orderBy: { year: "desc" },
          include: { artist: { select: { id: true, name: true, slug: true, image: true } } },
        },
      },
    });

    if (!artist) {
      return appError("ARTIST_NOT_FOUND", "This artist was not found.", 404);
    }

    return appOk({
      ...serializeArtist(artist, { paintingCount: artist.paintings.length }),
      paintings: artist.paintings.map(serializePainting),
    });
  } catch (error) {
    console.error("[app/artists/:id]", error);
    return appError("ARTIST_UNAVAILABLE", "Could not load this artist.", 500);
  }
}
