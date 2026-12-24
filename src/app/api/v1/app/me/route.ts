import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { loadAppUser, requireAppUser, serializeMe } from "@/lib/app-auth";
import { forgetArtist } from "@/lib/profiles/claims";
import { deleteProfileImage } from "@/lib/profiles/images";
import { slugify } from "@/lib/utils";

export async function GET(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const user = await loadAppUser(auth.id);
  if (!user) return appError("UNAUTHORIZED", "Sign in to continue.", 401);
  return appOkPrivate(serializeMe(user));
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  try {
    const body = await req.json();
    const data: {
      name?: string;
      username?: string;
      bio?: string | null;
      country?: string | null;
      website?: string | null;
      specializations?: string[];
      mediaInterests?: string[];
      watercolorStartYear?: number | null;
    } = {};

    if (typeof body.name === "string") data.name = body.name.trim().slice(0, 80);
    if (typeof body.bio === "string") data.bio = body.bio.trim().slice(0, 2000) || null;
    if (typeof body.country === "string") data.country = body.country.trim().slice(0, 80) || null;
    if (typeof body.website === "string") data.website = body.website.trim().slice(0, 300) || null;
    if (Array.isArray(body.specializations)) {
      data.specializations = body.specializations.map(String).slice(0, 12);
    }
    if (Array.isArray(body.mediaInterests)) {
      data.mediaInterests = body.mediaInterests.map(String).slice(0, 12);
    }
    if (body.watercolorStartYear === null || typeof body.watercolorStartYear === "number") {
      data.watercolorStartYear = body.watercolorStartYear;
    }
    if (typeof body.username === "string") {
      const username = slugify(body.username).slice(0, 24);
      if (!username) {
        return appError("INVALID_USERNAME", "Choose a simpler username.", 400);
      }
      const taken = await db.user.findFirst({
        where: { username, NOT: { id: auth.id } },
        select: { id: true },
      });
      if (taken) {
        return appError("USERNAME_TAKEN", "That username is already taken.", 409);
      }
      data.username = username;
    }

    const user = await db.user.update({
      where: { id: auth.id },
      data,
    });
    const loaded = await loadAppUser(user.id);
    return appOkPrivate(serializeMe(loaded!));
  } catch (error) {
    console.error("[app/me PATCH]", error);
    return appError("PROFILE_UPDATE_FAILED", "Could not update the profile.", 500);
  }
}

export async function DELETE(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  try {
    const stamp = auth.id.slice(0, 10);
    const images = await db.$transaction(async (tx) => {
      const found = await forgetArtist(tx, auth.id);
      await tx.refreshToken.deleteMany({ where: { userId: auth.id } });
      await tx.communityArtwork.deleteMany({ where: { authorId: auth.id } });
      await tx.communityFollow.deleteMany({
        where: { OR: [{ followerId: auth.id }, { followingId: auth.id }] },
      });
      await tx.communityAppreciate.deleteMany({ where: { userId: auth.id } });
      await tx.communitySave.deleteMany({ where: { userId: auth.id } });
      await tx.communityReport.deleteMany({
        where: { OR: [{ userId: auth.id }, { reportedUserId: auth.id }] },
      });
      await tx.communityBlock.deleteMany({
        where: { OR: [{ blockerId: auth.id }, { blockedId: auth.id }] },
      });
      await tx.communityComment.deleteMany({ where: { userId: auth.id } });
      await tx.referenceSave.deleteMany({ where: { userId: auth.id } });
      await tx.notification.deleteMany({ where: { userId: auth.id } });
      await tx.account.deleteMany({ where: { userId: auth.id } });
      await tx.session.deleteMany({ where: { userId: auth.id } });
      await tx.user.update({
        where: { id: auth.id },
        data: {
          name: "Deleted member",
          username: `deleted-${stamp}`,
          email: `deleted-${stamp}@invalid.wcwiki`,
          hashedPassword: null,
          image: null,
          bio: null,
          website: null,
          country: null,
          specializations: [],
          mediaInterests: [],
        },
      });
      return found;
    });
    await Promise.all(images.map(deleteProfileImage));
    return appOkPrivate({ deleted: true });
  } catch (error) {
    console.error("[app/me DELETE]", error);
    return appError("ACCOUNT_DELETE_FAILED", "Could not delete this account.", 500);
  }
}
