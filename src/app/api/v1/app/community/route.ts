import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import {
  appError,
  appOk,
  appOkPrivate,
  appOkPrivatePaged,
  listPage,
  parseListParams,
} from "@/lib/app-api";
import { getAppUserId, requireAppUser, uniqueUsername } from "@/lib/app-auth";
import {
  PUBLIC_ARTWORK_WHERE,
  artworkInclude,
  notifyFollowersOfPublish,
  rateLimit,
  serializeCommunityArtwork,
  uniqueArtworkSlug,
} from "@/lib/community";
import {
  blockedUserIdsFor,
  excludeBlockedAuthors,
  requireCommunityActive,
} from "@/lib/moderation";

export async function GET(req: NextRequest) {
  try {
    const { limit, offset } = parseListParams(req);
    const tab = req.nextUrl.searchParams.get("tab") || "recent";

    const userId = await getAppUserId(req);
    const blockedIds = await blockedUserIdsFor(userId);
    const blockedFilter = excludeBlockedAuthors(blockedIds);

    if (tab === "following") {
      if (!userId) {
        return appOkPrivatePaged([], listPage(0, limit, 0));
      }
    }

    const where =
      tab === "following" && userId
        ? {
            ...PUBLIC_ARTWORK_WHERE,
            ...blockedFilter,
            author: { followers: { some: { followerId: userId } }, suspendedAt: null },
          }
        : tab === "featured"
          ? { ...PUBLIC_ARTWORK_WHERE, ...blockedFilter, featured: true, author: { suspendedAt: null } }
          : { ...PUBLIC_ARTWORK_WHERE, ...blockedFilter, author: { suspendedAt: null } };

    const [rows, total] = await Promise.all([
      db.communityArtwork.findMany({
        where,
        orderBy: { publishedAt: "desc" },
        skip: offset,
        take: limit,
        include: artworkInclude,
      }),
      db.communityArtwork.count({ where }),
    ]);

    let appreciatedIds = new Set<string>();
    if (userId && rows.length) {
      const votes = await db.communityAppreciate.findMany({
        where: { userId, artworkId: { in: rows.map((row) => row.id) } },
        select: { artworkId: true },
      });
      appreciatedIds = new Set(votes.map((vote) => vote.artworkId));
    }

    const payload = rows.map((row) =>
      serializeCommunityArtwork(row, { appreciated: appreciatedIds.has(row.id) })
    );
    return userId
      ? appOkPrivatePaged(payload, listPage(offset, limit, total))
      : appOk(payload, listPage(offset, limit, total));
  } catch (error) {
    console.error("[app/community]", error);
    return appError("COMMUNITY_UNAVAILABLE", "Could not load community paintings.", 500);
  }
}

export async function POST(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  const bodyPreview = await req.clone().json().catch(() => ({}));
  const active = await requireCommunityActive(auth.id, {
    requireTerms: true,
    acceptTerms: Boolean(bodyPreview?.acceptTerms),
  });
  if (active instanceof Response) return active;

  if (!rateLimit(`publish:${auth.id}`, 8, 60 * 60 * 1000)) {
    return appError("RATE_LIMITED", "Too many paintings published this hour.", 429);
  }

  try {
    const body = await req.json();
    const title = typeof body.title === "string" ? body.title.trim().slice(0, 120) : "";
    const note = typeof body.note === "string" ? body.note.trim().slice(0, 2000) || null : null;
    const imagePath =
      typeof body.imagePath === "string"
        ? body.imagePath
        : typeof body.imageUrl === "string"
          ? body.imageUrl
          : "";
    const thumbnailPath =
      typeof body.thumbnailPath === "string"
        ? body.thumbnailPath
        : typeof body.thumbnailUrl === "string"
          ? body.thumbnailUrl
          : imagePath;
    const techniques = Array.isArray(body.techniques)
      ? body.techniques.map(String).map((item: string) => item.trim()).filter(Boolean).slice(0, 8)
      : [];

    if (!title) {
      return appError("INVALID_TITLE", "Give the painting a title.", 400, {
        title: "Required",
      });
    }
    if (!imagePath || !imagePath.includes("/uploads/community/")) {
      return appError("INVALID_IMAGE", "Upload a painting photo first.", 400);
    }

    let referenceId: string | null = null;
    if (typeof body.referenceId === "string" && body.referenceId) {
      const reference = await db.paintingReference.findFirst({
        where: {
          status: "APPROVED",
          OR: [{ id: body.referenceId }, { slug: body.referenceId }],
        },
        select: { id: true },
      });
      if (!reference) {
        return appError("REFERENCE_NOT_FOUND", "That painting reference was not found.", 400);
      }
      referenceId = reference.id;
    }

    const user = await db.user.findUnique({
      where: { id: auth.id },
      select: { id: true, username: true, name: true, email: true },
    });
    if (!user) return appError("UNAUTHORIZED", "Sign in to continue.", 401);
    if (!user.username) {
      await db.user.update({
        where: { id: user.id },
        data: { username: await uniqueUsername(user.name || user.email || "artist") },
      });
    }

    const toPath = (value: string) => {
      try {
        const url = new URL(value);
        return url.pathname;
      } catch {
        return value.startsWith("/") ? value : `/${value}`;
      }
    };

    const storedImage = toPath(imagePath);
    const storedThumb = toPath(thumbnailPath);

    const created = await db.communityArtwork.create({
      data: {
        slug: await uniqueArtworkSlug(title),
        title,
        note,
        imageUrl: storedImage,
        thumbnailUrl: storedThumb,
        width: typeof body.width === "number" ? body.width : null,
        height: typeof body.height === "number" ? body.height : null,
        techniques,
        authorId: auth.id,
        referenceId,
      },
      include: artworkInclude,
    });

    await notifyFollowersOfPublish({
      authorId: auth.id,
      authorName: created.author.name || user.name || "A painter you follow",
      slug: created.slug,
      title: created.title,
    }).catch((error) => console.error("[community notify followers]", error));

    return appOkPrivate(serializeCommunityArtwork(created), 201);
  } catch (error) {
    console.error("[app/community POST]", error);
    return appError("PUBLISH_FAILED", "Could not publish the painting.", 500);
  }
}
