import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

/** Staff keep this artist through a published profile, or the verified artist does, so nothing else may change it. */
export const isManagedArtist = async (artistId: string) =>
  (await db.artist.count({
    where: { id: artistId, OR: [{ connectedUserId: { not: null } }, { profile: { published: { not: Prisma.DbNull } } }] },
  })) > 0;

export const managedArtistAnswer = () =>
  NextResponse.json({ error: "wcWIKI staff keep this page. Use Report a mistake on the page." }, { status: 409 });
