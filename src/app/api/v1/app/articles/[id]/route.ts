import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, serializeArticle } from "@/lib/app-api";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const article = await db.article.findFirst({
      where: {
        status: "APPROVED",
        OR: [{ id }, { slug: id }],
      },
      include: { author: { select: { id: true, name: true, image: true } } },
    });

    if (!article) {
      return appError("ARTICLE_NOT_FOUND", "This article was not found.", 404);
    }

    return appOk(serializeArticle(article, { includeBody: true }));
  } catch (error) {
    console.error("[app/articles/:id]", error);
    return appError("ARTICLE_UNAVAILABLE", "Could not load this article.", 500);
  }
}
