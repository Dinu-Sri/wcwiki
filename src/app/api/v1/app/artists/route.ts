import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, listPage, parseListParams, serializeArtist } from "@/lib/app-api";

export async function GET(req: NextRequest) {
  try {
    const { limit, offset, q } = parseListParams(req);
    const where = q
      ? {
          OR: [
            { name: { contains: q, mode: "insensitive" as const } },
            { nationality: { contains: q, mode: "insensitive" as const } },
            { bio: { contains: q, mode: "insensitive" as const } },
          ],
        }
      : {};

    const [rows, total] = await Promise.all([
      db.artist.findMany({
        where,
        orderBy: { name: "asc" },
        skip: offset,
        take: limit,
        include: { _count: { select: { paintings: true } } },
      }),
      db.artist.count({ where }),
    ]);

    return appOk(
      rows.map((artist) =>
        serializeArtist(artist, { paintingCount: artist._count.paintings })
      ),
      listPage(offset, limit, total)
    );
  } catch (error) {
    console.error("[app/artists]", error);
    return appError("ARTISTS_UNAVAILABLE", "Could not load artists.", 500);
  }
}
