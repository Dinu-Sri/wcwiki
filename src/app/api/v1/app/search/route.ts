import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { meili, INDEXES } from "@/lib/search/client";
import {
  appError,
  appOk,
  serializeArticle,
  serializeArtist,
  serializePainting,
  serializeReference,
} from "@/lib/app-api";

function logSearch(query: string, results: number, req: NextRequest) {
  const country = req.headers.get("cf-ipcountry") || req.headers.get("x-country") || null;
  const userAgent = req.headers.get("user-agent")?.slice(0, 200) || null;
  db.searchQuery
    .create({
      data: {
        query: query.toLowerCase(),
        category: "all",
        results,
        country,
        userAgent,
      },
    })
    .catch(() => {});
}

export async function GET(req: NextRequest) {
  const query = req.nextUrl.searchParams.get("q")?.trim() || "";
  if (!query) {
    return appOk({
      articles: [],
      references: [],
      artists: [],
      paintings: [],
    });
  }

  try {
    const searchOptions = {
      limit: 8,
      attributesToHighlight: [] as string[],
      matchingStrategy: "frequency" as const,
    };

    const [artists, paintings, articles, references] = await Promise.all([
      meili
        .index(INDEXES.ARTISTS)
        .search(query, searchOptions)
        .catch(() => ({ hits: [] as Array<{ id: string }> })),
      meili
        .index(INDEXES.PAINTINGS)
        // The index also holds paintings of artist pages, which the app cannot open yet.
        .search(query, { ...searchOptions, limit: 50 })
        .catch(() => ({ hits: [] as Array<{ id: string }> })),
      meili
        .index(INDEXES.ARTICLES)
        .search(query, searchOptions)
        .catch(() => ({ hits: [] as Array<{ id: string }> })),
      db.paintingReference.findMany({
        where: {
          status: "APPROVED",
          OR: [
            { title: { contains: query, mode: "insensitive" } },
            { description: { contains: query, mode: "insensitive" } },
            { tags: { hasSome: [query.toLowerCase()] } },
          ],
        },
        take: 8,
        include: { category: { select: { id: true, name: true, slug: true } } },
      }),
    ]);

    const artistIdList = hitIds(artists.hits);
    const paintingIdList = hitIds(paintings.hits);
    const articleIdList = hitIds(articles.hits);

    const [artistRows, paintingRows, articleRows] = await Promise.all([
      artistIdList.length
        ? db.artist.findMany({
            where: { id: { in: artistIdList } },
            include: { _count: { select: { paintings: true } } },
          })
        : Promise.resolve([]),
      paintingIdList.length
        ? db.painting.findMany({
            where: { id: { in: paintingIdList } },
            take: searchOptions.limit,
            include: { artist: { select: { id: true, name: true, slug: true, image: true } } },
          })
        : Promise.resolve([]),
      articleIdList.length
        ? db.article.findMany({
            where: { id: { in: articleIdList }, status: "APPROVED" },
            include: { author: { select: { id: true, name: true, image: true } } },
          })
        : Promise.resolve([]),
    ]);

    const total =
      artistRows.length +
      paintingRows.length +
      articleRows.length +
      references.length;
    logSearch(query, total, req);

    return appOk({
      articles: articleRows.map((article) => serializeArticle(article)),
      references: references.map(serializeReference),
      artists: artistRows.map((artist) =>
        serializeArtist(artist, { paintingCount: artist._count.paintings })
      ),
      paintings: paintingRows.map(serializePainting),
    });
  } catch (error) {
    console.error("[app/search]", error);
    return appError("SEARCH_UNAVAILABLE", "Could not search wcWIKI.", 500);
  }
}

function hitIds(hits: unknown) {
  if (!Array.isArray(hits)) return [] as string[];
  return hits
    .map((hit) => (hit && typeof hit === "object" && "id" in hit ? String((hit as { id: unknown }).id) : ""))
    .filter(Boolean);
}
