import { type ArtistProfile, ProfileKind } from "@prisma/client";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { changeProfile, readBody, recordChange, Refusal, returnToProposed, staffRoute, verdictOf, withEvidence } from "@/lib/profiles/staff";
import { parseBiography, parseQuestions, sourceIdsIn } from "@/lib/profiles/text";

type Context = { params: Promise<{ id: string }> };
type Changes = Partial<Pick<ArtistProfile, "name" | "kind" | "summary" | "state">> & {
  biography?: { heading: string; text: string }[];
  questions?: { question: string; answer: string }[];
};

// GET /api/admin/profiles/[id]
export async function GET(_req: NextRequest, { params }: Context) {
  return staffRoute(async () => {
    const { id } = await params;
    const profile = await db.artistProfile.findUnique({
      where: { id },
      include: {
        sources: { orderBy: { createdAt: "asc" } },
        images: { orderBy: [{ position: "asc" }, { createdAt: "asc" }] },
        facts: { orderBy: [{ kind: "asc" }, { position: "asc" }, { createdAt: "asc" }], include: withEvidence },
      },
    });
    if (!profile) throw new Refusal(404, "Profile not found");
    return { ...profile, facts: profile.facts.map((fact) => ({ ...fact, verdict: verdictOf(fact, profile.kind) })) };
  });
}

function parseChanges(body: Record<string, unknown>): Changes {
  const changes: Changes = {};
  for (const [field, value] of Object.entries(body)) {
    const invalid = new Refusal(400, `The ${field} is not valid`);
    switch (field) {
      case "name":
        if (typeof value !== "string" || !value.trim() || value.length > 200) throw invalid;
        changes.name = value.trim();
        break;
      case "kind":
        if (value !== ProfileKind.LIVING && value !== ProfileKind.HISTORICAL) throw invalid;
        changes.kind = value;
        break;
      case "summary":
        if (value !== null && (typeof value !== "string" || value.length > 1000)) throw invalid;
        changes.summary = value?.trim() || null;
        break;
      case "biography":
        changes.biography = parseBiography(value) ?? undefined;
        if (!changes.biography) throw new Refusal(400, "Every section needs a heading and text");
        break;
      case "questions":
        changes.questions = parseQuestions(value) ?? undefined;
        if (!changes.questions) throw new Refusal(400, "Every question needs an answer");
        break;
      case "state":
        // Publishing arrives with the public page.
        if (value !== "DRAFT" && value !== "IN_REVIEW") throw invalid;
        changes.state = value;
        break;
      default:
        throw new Refusal(400, `Unknown field: ${field}`);
    }
  }
  if (!Object.keys(changes).length) throw new Refusal(400, "Nothing to change");
  return changes;
}

// PATCH /api/admin/profiles/[id]
export async function PATCH(req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const { id } = await params;
    const changes = parseChanges(await readBody(req));
    return changeProfile(id, async (tx, profile) => {
      const used = sourceIdsIn(JSON.stringify([changes.summary, changes.biography, changes.questions]));
      if (used.length && (await tx.profileSource.count({ where: { profileId: id, id: { in: used } } })) !== used.length) {
        throw new Refusal(400, "The text names a source that is not on this profile");
      }
      const before = Object.fromEntries(Object.keys(changes).map((field) => [field, profile[field as keyof ArtistProfile]]));
      if (changes.kind && changes.kind !== profile.kind) {
        await returnToProposed(tx, id, { kind: { in: ["BIRTH", "DEATH"] } });
      }
      const saved = await tx.artistProfile.update({ where: { id }, data: changes });
      await recordChange(tx, { profileId: id, userId: user.id, action: "update", target: "profile", before, after: changes });
      return saved;
    });
  });
}
