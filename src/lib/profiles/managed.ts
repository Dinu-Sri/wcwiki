import { NextResponse } from "next/server";
import { Prisma } from "@prisma/client";
import { db } from "@/lib/db";

/** Staff keep this artist's details through a published profile, so nothing else may change them. */
export const isManagedArtist = async (artistId: string) =>
  (await db.artistProfile.count({ where: { artistId, published: { not: Prisma.DbNull } } })) > 0;

export const managedArtistAnswer = () =>
  NextResponse.json({ error: "wcWIKI staff keep this page. Use Report a mistake on the page." }, { status: 409 });
