import { NextRequest, NextResponse } from "next/server";
import { stripHtml } from "@/lib/search/utils";
import { DISCOVER_REFERENCE_CHIPS } from "@/lib/reference-taxonomy";

const PUBLIC_BASE = process.env.NEXT_PUBLIC_BASE_URL || "https://wcwiki.org";

export function publicAssetUrl(url: string | null | undefined): string | null {
  if (!url) return null;
  if (url.startsWith("http://") || url.startsWith("https://")) return url;
  const path = url.startsWith("/") ? url : `/${url}`;
  return `${PUBLIC_BASE}${path}`;
}

export function appError(
  code: string,
  message: string,
  status: number,
  fieldErrors: Record<string, string> | null = null
) {
  return NextResponse.json(
    {
      error: {
        code,
        message,
        fieldErrors,
      },
    },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export function appOkPrivate(data: unknown, status = 200) {
  return NextResponse.json(
    { data },
    {
      status,
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export function appOkPrivatePaged(
  data: unknown,
  page: {
    nextCursor: string | null;
    hasMore: boolean;
    total?: number;
    limit?: number;
    offset?: number;
  }
) {
  return NextResponse.json(
    { data, page },
    {
      headers: {
        "Cache-Control": "no-store",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export function appOk(
  data: unknown,
  page?: {
    nextCursor: string | null;
    hasMore: boolean;
    total?: number;
    limit?: number;
    offset?: number;
  }
) {
  return NextResponse.json(
    page ? { data, page } : { data },
    {
      headers: {
        "Cache-Control": "public, max-age=30",
        "Access-Control-Allow-Origin": "*",
      },
    }
  );
}

export function parseListParams(req: NextRequest) {
  const searchParams = req.nextUrl.searchParams;
  const limit = Math.min(
    Math.max(parseInt(searchParams.get("limit") || "20", 10) || 20, 1),
    50
  );
  const cursor = searchParams.get("cursor");
  const offset = cursor
    ? Math.max(parseInt(cursor, 10) || 0, 0)
    : Math.max(parseInt(searchParams.get("offset") || "0", 10) || 0, 0);
  const q = searchParams.get("q")?.trim() || "";
  const chip = searchParams.get("chip")?.trim() || "";
  const category = searchParams.get("category")?.trim() || "";
  return { limit, offset, q, chip, category };
}

export function listPage(offset: number, limit: number, total: number) {
  const hasMore = offset + limit < total;
  return {
    nextCursor: hasMore ? String(offset + limit) : null,
    hasMore,
    total,
    limit,
    offset,
  };
}

export function licenseSummary(license: string, attributionName: string | null) {
  const isCcBy = license === "CC_BY_4_0" || license.toUpperCase().includes("CC BY");
  return {
    code: license,
    label: isCcBy ? "CC BY 4.0" : license.replace(/_/g, " "),
    paintingPermission: true,
    attributionRequired: isCcBy,
    attributionText: attributionName
      ? `Credit ${attributionName}`
      : isCcBy
        ? "Attribution required"
        : null,
    commercialPainting: "See license details",
  };
}

export function serializeArtist(
  artist: {
    id: string;
    name: string;
    slug: string;
    bio: string | null;
    nationality: string | null;
    birthYear: number | null;
    deathYear: number | null;
    styles: string[];
    image: string | null;
    website: string | null;
  },
  extras?: { paintingCount?: number }
) {
  return {
    id: artist.id,
    type: "artist" as const,
    name: artist.name,
    slug: artist.slug,
    bio: artist.bio,
    nationality: artist.nationality,
    birthYear: artist.birthYear,
    deathYear: artist.deathYear,
    styles: artist.styles,
    imageUrl: publicAssetUrl(artist.image),
    website: artist.website,
    paintingCount: extras?.paintingCount ?? null,
  };
}

export function serializePainting(painting: {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  medium: string | null;
  surface: string | null;
  width: number | null;
  height: number | null;
  year: number | null;
  tags: string[];
  images: string[];
  sourceUrl: string | null;
  attribution: string | null;
  artist?: {
    id: string;
    name: string;
    slug: string;
    image: string | null;
  } | null;
}) {
  const images = painting.images.map((url) => publicAssetUrl(url)).filter(Boolean) as string[];
  return {
    id: painting.id,
    type: "painting" as const,
    title: painting.title,
    slug: painting.slug,
    description: painting.description,
    medium: painting.medium,
    surface: painting.surface,
    width: painting.width,
    height: painting.height,
    year: painting.year,
    tags: painting.tags,
    imageUrl: images[0] ?? null,
    images,
    sourceUrl: painting.sourceUrl,
    attribution: painting.attribution,
    artist: painting.artist
      ? {
          id: painting.artist.id,
          name: painting.artist.name,
          slug: painting.artist.slug,
          imageUrl: publicAssetUrl(painting.artist.image),
        }
      : null,
  };
}

export function serializeArticle(
  article: {
    id: string;
    title: string;
    slug: string;
    body?: string;
    excerpt: string | null;
    coverImage: string | null;
    tags: string[];
    language: string;
    publishedAt: Date | null;
    author?: { id: string; name: string | null; image: string | null } | null;
  },
  options?: { includeBody?: boolean }
) {
  const excerpt =
    article.excerpt ||
    (article.body ? stripHtml(article.body).slice(0, 180) : null);
  return {
    id: article.id,
    type: "article" as const,
    title: article.title,
    slug: article.slug,
    excerpt,
    coverImageUrl: publicAssetUrl(article.coverImage),
    tags: article.tags,
    language: article.language,
    publishedAt: article.publishedAt?.toISOString() ?? null,
    authorName: article.author?.name ?? "wcWIKI",
    authorImageUrl: publicAssetUrl(article.author?.image ?? null),
    ...(options?.includeBody
      ? {
          bodyHtml: article.body ?? "",
          bodyText: stripHtml(article.body ?? ""),
        }
      : {}),
  };
}

export function serializeReference(reference: {
  id: string;
  title: string;
  slug: string;
  description: string | null;
  tags: string[];
  country: string | null;
  city: string | null;
  previewUrl: string;
  thumbnailUrl: string;
  fullImageUrl: string | null;
  width: number | null;
  height: number | null;
  license: string;
  attributionName: string | null;
  attributionUrl: string | null;
  status: string;
  category?: { id: string; name: string; slug: string } | null;
}) {
  const approved = reference.status === "APPROVED";
  return {
    id: reference.id,
    type: "reference" as const,
    title: reference.title,
    slug: reference.slug,
    description: reference.description,
    tags: reference.tags,
    country: reference.country,
    city: reference.city,
    category: reference.category?.name ?? null,
    categorySlug: reference.category?.slug ?? null,
    thumbnailUrl: publicAssetUrl(reference.thumbnailUrl),
    previewUrl: publicAssetUrl(reference.previewUrl),
    fullImageUrl: publicAssetUrl(reference.fullImageUrl),
    width: reference.width,
    height: reference.height,
    approved,
    approvedLabel: approved ? "Approved Painting Reference" : null,
    license: licenseSummary(reference.license, reference.attributionName),
    attributionName: reference.attributionName,
    attributionUrl: reference.attributionUrl,
  };
}

export function referenceChipFilter(chip: string) {
  if (!chip || chip === "For You") return undefined;
  const names = DISCOVER_REFERENCE_CHIPS[chip];
  if (!names || names.length === 0) return undefined;
  return names;
}
