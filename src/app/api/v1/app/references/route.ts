import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  appError,
  appOk,
  listPage,
  parseListParams,
  referenceChipFilter,
  serializeReference,
} from "@/lib/app-api";

export async function GET(req: NextRequest) {
  try {
    const { limit, offset, q, chip, category } = parseListParams(req);
    const chipNames = referenceChipFilter(chip);

    const where = {
      status: "APPROVED" as const,
      ...(category
        ? { category: { slug: category } }
        : chipNames
          ? { category: { name: { in: chipNames } } }
          : {}),
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" as const } },
              { description: { contains: q, mode: "insensitive" as const } },
              { tags: { hasSome: [q.toLowerCase()] } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      db.paintingReference.findMany({
        where,
        orderBy: { createdAt: "desc" },
        skip: offset,
        take: limit,
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
      db.paintingReference.count({ where }),
    ]);

    return appOk(rows.map(serializeReference), listPage(offset, limit, total));
  } catch (error) {
    console.error("[app/references]", error);
    return appError("REFERENCES_UNAVAILABLE", "Could not load painting references.", 500);
  }
}
