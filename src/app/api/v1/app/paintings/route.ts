import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, listPage, parseListParams, serializePainting } from "@/lib/app-api";

export async function GET(req: NextRequest) {
  try {
    const { limit, offset, q } = parseListParams(req);
    const where = q
      ? {
          OR: [
            { title: { contains: q, mode: "insensitive" as const } },
            { description: { contains: q, mode: "insensitive" as const } },
            { medium: { contains: q, mode: "insensitive" as const } },
            { tags: { hasSome: [q.toLowerCase()] } },
            { artist: { name: { contains: q, mode: "insensitive" as const } } },
          ],
        }
      : {};

    const [rows, total] = await Promise.all([
      db.painting.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: offset,
        take: limit,
        include: { artist: { select: { id: true, name: true, slug: true, image: true } } },
      }),
      db.painting.count({ where }),
    ]);

    return appOk(rows.map(serializePainting), listPage(offset, limit, total));
  } catch (error) {
    console.error("[app/paintings]", error);
    return appError("PAINTINGS_UNAVAILABLE", "Could not load artworks.", 500);
  }
}
