import { db } from "@/lib/db";
import { appError, appOk, serializeArticle, serializePainting, serializeReference } from "@/lib/app-api";
import {
  PUBLIC_ARTWORK_WHERE,
  artworkInclude,
  serializeCommunityArtwork,
} from "@/lib/community";

export async function GET() {
  try {
    const [stats, featuredReference, learn, artworks, community] = await Promise.all([
      Promise.all([
        db.artist.count(),
        db.painting.count(),
        db.article.count({ where: { status: "APPROVED" } }),
        db.paintingReference.count({ where: { status: "APPROVED" } }),
      ]),
      db.paintingReference.findFirst({
        where: { status: "APPROVED" },
        orderBy: { createdAt: "desc" },
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
      db.article.findMany({
        where: { status: "APPROVED" },
        orderBy: { publishedAt: "desc" },
        take: 2,
        include: { author: { select: { id: true, name: true, image: true } } },
      }),
      db.painting.findMany({
        orderBy: { createdAt: "desc" },
        take: 2,
        include: { artist: { select: { id: true, name: true, slug: true, image: true } } },
      }),
      db.communityArtwork.findMany({
        where: PUBLIC_ARTWORK_WHERE,
        orderBy: { publishedAt: "desc" },
        take: 2,
        include: artworkInclude,
      }),
    ]);

    const [artists, paintings, articles, references] = stats;

    return appOk({
      stats: { artists, paintings, articles, references },
      featuredReference: featuredReference ? serializeReference(featuredReference) : null,
      learn: learn.map((article) => serializeArticle(article)),
      artworks: artworks.map((painting) => serializePainting(painting)),
      community: community.map((row) => serializeCommunityArtwork(row)),
    });
  } catch (error) {
    console.error("[app/home]", error);
    return appError("HOME_UNAVAILABLE", "Could not load the home feed.", 500);
  }
}
