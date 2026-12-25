import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { listedPaintings } from "@/lib/profiles/listed";

export async function GET() {
  try {
    const [artists, paintings, articles, references, community, onArtistPages] = await Promise.all([
      db.artist.count(),
      db.painting.count(),
      db.article.count({ where: { status: "APPROVED" } }),
      db.paintingReference.count({ where: { status: "APPROVED" } }),
      db.communityArtwork.count({ where: { status: "PUBLISHED", visibility: "PUBLIC" } }),
      listedPaintings(),
    ]);

    return NextResponse.json({ artists, paintings: paintings + onArtistPages.length, articles, references, community });
  } catch {
    return NextResponse.json({ artists: 0, paintings: 0, articles: 0, references: 0, community: 0 });
  }
}
