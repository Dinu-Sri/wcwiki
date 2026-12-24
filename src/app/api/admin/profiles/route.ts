import { ProfileKind } from "@prisma/client";
import { draftFrom } from "@/lib/profiles/starting-draft";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { readBody, recordChange, Refusal, writerRoute, verdictOf, withEvidence } from "@/lib/profiles/staff";
import { generateSlug } from "@/lib/slug";

// GET /api/admin/profiles — every profile, with how many facts still need sources
export async function GET(req: NextRequest) {
  return writerRoute(req, async () => {
    const profiles = await db.artistProfile.findMany({
      orderBy: { updatedAt: "desc" },
      include: { facts: { include: withEvidence } },
    });
    return profiles.map(({ id, name, slug, kind, state, updatedAt, facts, published }) => ({
      id, name, slug, kind, state, updatedAt,
      live: published !== null,
      facts: facts.length,
      blocked: facts.filter((fact) => verdictOf(fact, kind).result === "BLOCKED").length,
    }));
  });
}

async function startingPoint(body: Record<string, unknown>) {
  if (typeof body.artistId === "string") {
    const artist = await db.artist.findUnique({ where: { id: body.artistId } });
    if (!artist) throw new Refusal(404, "Artist not found");
    const other = await db.artistProfile.findFirst({ where: { OR: [{ artistId: artist.id }, { slug: artist.slug }] } });
    if (other) {
      throw new Refusal(409, `The profile "${other.name}" already uses this artist's address. If it is the same artist, continue with that profile.`);
    }
    const kind = artist.deathYear ? ProfileKind.HISTORICAL : ProfileKind.LIVING;
    return { data: { artistId: artist.id, name: artist.name, slug: artist.slug, kind }, draft: draftFrom(artist) };
  }
  const name = typeof body.name === "string" ? body.name.trim() : "";
  const kind = Object.values(ProfileKind).find((item) => item === body.kind);
  if (!name || name.length > 200 || !kind) throw new Refusal(400, "Give a name and say if the artist is living");
  const data = { artistId: null, name, slug: await generateSlug(name, "artistProfile"), kind };
  return { data, draft: { facts: [], sources: [] } };
}

// POST /api/admin/profiles — start from { artistId } or { name, kind }
export async function POST(req: NextRequest) {
  return writerRoute(req, async (user) => {
    const { data, draft } = await startingPoint(await readBody(req));
    return db.$transaction(async (tx) => {
      const profile = await tx.artistProfile.create({
        data: { ...data, facts: { create: draft.facts }, sources: { create: draft.sources } },
      });
      await recordChange(tx, { profileId: profile.id, userId: user.id, via: user.via, action: "create", target: "profile", after: data });
      return profile;
    });
  }, 201);
}
