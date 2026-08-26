import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, listPage, parseListParams, serializeArticle } from "@/lib/app-api";

export async function GET(req: NextRequest) {
  try {
    const { limit, offset, q } = parseListParams(req);
    const where = {
      status: "APPROVED" as const,
      ...(q
        ? {
            OR: [
              { title: { contains: q, mode: "insensitive" as const } },
              { excerpt: { contains: q, mode: "insensitive" as const } },
              { tags: { hasSome: [q.toLowerCase()] } },
            ],
          }
        : {}),
    };

    const [rows, total] = await Promise.all([
      db.article.findMany({
        where,
        orderBy: { publishedAt: "desc" },
        skip: offset,
        take: limit,
        include: { author: { select: { id: true, name: true, image: true } } },
      }),
      db.article.count({ where }),
    ]);

    return appOk(
      rows.map((article) => serializeArticle(article)),
      listPage(offset, limit, total)
    );
  } catch (error) {
    console.error("[app/articles]", error);
    return appError("ARTICLES_UNAVAILABLE", "Could not load articles.", 500);
  }
}
