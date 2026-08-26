import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { loadAppUser, requireAppUser, serializeMe } from "@/lib/app-auth";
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
