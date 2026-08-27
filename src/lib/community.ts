import { randomBytes } from "crypto";
import { db } from "@/lib/db";
import { publicAssetUrl } from "@/lib/app-api";
import { slugify } from "@/lib/utils";

export const PUBLIC_ARTWORK_WHERE = {
  status: "PUBLISHED" as const,
  visibility: "PUBLIC" as const,
};

const artworkInclude = {
  author: {
    select: {
      id: true,
      name: true,
      username: true,
      image: true,
    },
  },
  reference: {
    select: {
      id: true,
      title: true,
      slug: true,
      status: true,
    },
  },
} as const;

export async function followingIdsFor(
  viewerId: string | null | undefined,
  authorIds: string[]
) {
  if (!viewerId) return new Set<string>();
  const ids = [...new Set(authorIds.filter((id) => id && id !== viewerId))];
  if (!ids.length) return new Set<string>();
  const rows = await db.communityFollow.findMany({
    where: { followerId: viewerId, followingId: { in: ids } },
    select: { followingId: true },
  });
  return new Set(rows.map((row) => row.followingId));
}

export function serializeCommunityArtwork(
  artwork: {
    id: string;
    slug: string;
    title: string;
    note: string | null;
    imageUrl: string;
    thumbnailUrl: string;
    width: number | null;
    height: number | null;
    techniques: string[];
    featured: boolean;
    appreciateCount: number;
    saveCount: number;
    commentCount?: number;
    publishedAt: Date;
    createdAt: Date;
    author: {
      id: string;
      name: string | null;
      username: string | null;
      image: string | null;
    };
    reference?: {
      id: string;
      title: string;
      slug: string;
      status: string;
    } | null;
  },
  extras?: {
    appreciated?: boolean;
    saved?: boolean;
    youFollowAuthor?: boolean;
    isSelf?: boolean;
  }
) {
  const approvedReference =
    artwork.reference && artwork.reference.status === "APPROVED"
      ? {
          id: artwork.reference.id,
          title: artwork.reference.title,
          slug: artwork.reference.slug,
        }
      : null;

  return {
    id: artwork.id,
    type: "communityArtwork" as const,
    slug: artwork.slug,
    title: artwork.title,
    note: artwork.note,
    imageUrl: publicAssetUrl(artwork.imageUrl),
    thumbnailUrl: publicAssetUrl(artwork.thumbnailUrl),
    width: artwork.width,
    height: artwork.height,
    techniques: artwork.techniques,
    featured: artwork.featured,
    appreciateCount: artwork.appreciateCount,
    saveCount: artwork.saveCount,
    commentCount: artwork.commentCount ?? 0,
    publishedAt: artwork.publishedAt.toISOString(),
    createdAt: artwork.createdAt.toISOString(),
    author: {
      id: artwork.author.id,
      name: artwork.author.name || "wcWIKI member",
      username: artwork.author.username,
      imageUrl: publicAssetUrl(artwork.author.image),
      youFollow: extras?.youFollowAuthor ?? false,
      isSelf: extras?.isSelf ?? false,
    },
    reference: approvedReference,
    appreciated: extras?.appreciated ?? false,
    saved: extras?.saved ?? false,
  };
}

export async function uniqueArtworkSlug(title: string) {
  const base = slugify(title).slice(0, 40) || "painting";
  for (let i = 0; i < 8; i += 1) {
    const suffix = randomBytes(3).toString("hex");
    const slug = `${base}-${suffix}`;
    const exists = await db.communityArtwork.findUnique({
      where: { slug },
      select: { id: true },
    });
    if (!exists) return slug;
  }
  return `${base}-${Date.now().toString(36)}`;
}

export function findPublicArtwork(idOrSlug: string) {
  return db.communityArtwork.findFirst({
    where: {
      ...PUBLIC_ARTWORK_WHERE,
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    include: artworkInclude,
  });
}

export function findOwnedOrPublicArtwork(idOrSlug: string, userId?: string | null) {
  return db.communityArtwork.findFirst({
    where: {
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
      AND: userId
        ? {
            OR: [
              PUBLIC_ARTWORK_WHERE,
              { authorId: userId, status: { not: "HIDDEN" } },
            ],
          }
        : PUBLIC_ARTWORK_WHERE,
    },
    include: artworkInclude,
  });
}

const hits = new Map<string, number[]>();

export function rateLimit(key: string, max: number, windowMs: number) {
  const now = Date.now();
  const recent = (hits.get(key) || []).filter((t) => now - t < windowMs);
  if (recent.length >= max) return false;
  recent.push(now);
  hits.set(key, recent);
  return true;
}

export function serializeMemberSummary(
  user: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
    bio?: string | null;
  },
  extras?: { youFollow?: boolean; isSelf?: boolean }
) {
  return {
    id: user.id,
    name: user.name || "wcWIKI member",
    username: user.username,
    imageUrl: publicAssetUrl(user.image),
    bio: user.bio ?? null,
    youFollow: extras?.youFollow ?? false,
    isSelf: extras?.isSelf ?? false,
  };
}

export function serializeComment(row: {
  id: string;
  body: string;
  createdAt: Date;
  user: {
    id: string;
    name: string | null;
    username: string | null;
    image: string | null;
  };
}) {
  return {
    id: row.id,
    body: row.body,
    createdAt: row.createdAt.toISOString(),
    author: {
      id: row.user.id,
      name: row.user.name || "wcWIKI member",
      username: row.user.username,
      imageUrl: publicAssetUrl(row.user.image),
    },
  };
}

export async function notifyFollowersOfPublish(input: {
  authorId: string;
  authorName: string;
  slug: string;
  title: string;
}) {
  const followers = await db.communityFollow.findMany({
    where: { followingId: input.authorId },
    select: { followerId: true },
  });
  if (!followers.length) return;
  await db.notification.createMany({
    data: followers.map((row) => ({
      userId: row.followerId,
      type: "COMMUNITY_FOLLOW_PUBLISH",
      message: `${input.authorName} published “${input.title}”`,
      link: `/community/${input.slug}`,
    })),
  });
}

export async function notifyUser(input: {
  userId: string;
  type: "COMMUNITY_FOLLOW" | "COMMUNITY_FOLLOW_PUBLISH" | "COMMUNITY_COMMENT";
  message: string;
  link: string;
}) {
  await db.notification.create({
    data: {
      userId: input.userId,
      type: input.type,
      message: input.message,
      link: input.link,
    },
  });
}

export function findMemberByUsername(username: string) {
  const handle = username.replace(/^@/, "").trim();
  return db.user.findFirst({
    where: { username: { equals: handle, mode: "insensitive" } },
    select: {
      id: true,
      name: true,
      username: true,
      image: true,
      bio: true,
      country: true,
      specializations: true,
      isArtist: true,
      artistVerified: true,
    },
  });
}

export { artworkInclude };
