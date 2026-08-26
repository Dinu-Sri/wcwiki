import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk } from "@/lib/app-api";

const MIN_QUERY_LENGTH = 3;
const MIN_QUERY_COUNT = 2;
const DB_WINDOW_DAYS = 90;
const TRENDING_WINDOW_DAYS = 7;
const TRENDING_MIN_COUNT = 1;

function isQualityQuery(q: string) {
  if (q.length < MIN_QUERY_LENGTH) return false;
  if (/^(.)\1+$/.test(q)) return false;
  return true;
}

export async function GET(req: NextRequest) {
  try {
    const q = req.nextUrl.searchParams.get("q")?.trim() || "";
    const limit = Math.min(parseInt(req.nextUrl.searchParams.get("limit") || "8", 10) || 8, 20);

    if (q.length >= 1) {
      const ql = q.toLowerCase();
      const popular = await db.searchQuery.groupBy({
        by: ["query"],
        where: {
          query: { contains: q, mode: "insensitive" },
          createdAt: { gte: new Date(Date.now() - DB_WINDOW_DAYS * 24 * 60 * 60 * 1000) },
        },
        _count: { query: true },
        orderBy: { _count: { query: "desc" } },
        take: 30,
      });

      const suggestions = [];
      for (const item of popular) {
        if (!isQualityQuery(item.query) || item._count.query < MIN_QUERY_COUNT) continue;
        if (item.query.toLowerCase() === ql) continue;
        suggestions.push({ text: item.query, count: item._count.query });
        if (suggestions.length >= limit) break;
      }

      return appOk({ suggestions, trending: false });
    }

    const trending = await db.searchQuery.groupBy({
      by: ["query"],
      where: {
        createdAt: { gte: new Date(Date.now() - TRENDING_WINDOW_DAYS * 24 * 60 * 60 * 1000) },
      },
      _count: { query: true },
      orderBy: { _count: { query: "desc" } },
      take: 30,
    });

    const suggestions = trending
      .filter((item) => isQualityQuery(item.query) && item._count.query >= TRENDING_MIN_COUNT)
      .slice(0, limit)
      .map((item) => ({ text: item.query, count: item._count.query }));

    return appOk({ suggestions, trending: true });
  } catch (error) {
    console.error("[app/suggest]", error);
    return appError("SUGGEST_UNAVAILABLE", "Could not load search suggestions.", 500);
  }
}
