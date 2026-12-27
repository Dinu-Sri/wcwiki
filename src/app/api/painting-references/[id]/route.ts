import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { PUBLIC_ARTWORK_WHERE } from "@/lib/community";
import { db } from "@/lib/db";
import type { ReferenceExtras } from "@/lib/reference-extras";

/** Whether this visitor saved the photo, and the public paintings made from it. */
export async function GET(_request: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  const [{ id }, session] = await Promise.all([params, auth()]);
  const userId = session?.user?.id;
  const [photo, save, paintings] = await Promise.all([
    db.paintingReference.findFirst({ where: { id, status: "APPROVED" }, select: { saveCount: true } }),
    userId ? db.referenceSave.findUnique({ where: { userId_referenceId: { userId, referenceId: id } }, select: { id: true } }) : null,
    db.communityArtwork.findMany({
      where: { ...PUBLIC_ARTWORK_WHERE, referenceId: id }, orderBy: [{ appreciateCount: "desc" }, { publishedAt: "desc" }], take: 9,
      select: { slug: true, title: true, thumbnailUrl: true, author: { select: { name: true, username: true } } },
    }),
  ]);
  if (!photo) return NextResponse.json({ error: "Reference not found" }, { status: 404 });
  const extras: ReferenceExtras = {
    signedIn: !!userId, saved: !!save, saves: photo.saveCount,
    paintings: paintings.map(({ slug, title, thumbnailUrl, author }) => ({ slug, title, image: thumbnailUrl, artist: author.name || author.username || "wcWIKI member" })),
  };
  return NextResponse.json(extras, { headers: { "Cache-Control": "private, no-store" } });
}
