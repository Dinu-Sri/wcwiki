import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, serializePainting } from "@/lib/app-api";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const painting = await db.painting.findFirst({
      where: { OR: [{ id }, { slug: id }] },
      include: { artist: { select: { id: true, name: true, slug: true, image: true } } },
    });

    if (!painting) {
      return appError("PAINTING_NOT_FOUND", "This artwork was not found.", 404);
    }

    return appOk(serializePainting(painting));
  } catch (error) {
    console.error("[app/paintings/:id]", error);
    return appError("PAINTING_UNAVAILABLE", "Could not load this artwork.", 500);
  }
}
