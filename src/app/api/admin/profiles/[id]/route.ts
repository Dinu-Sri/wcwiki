import { type ArtistProfile, ProfileKind } from "@prisma/client";
import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { changeProfile, readBody, recordChange, Refusal, returnToProposed, staffRoute, verdictOf, withEvidence } from "@/lib/profiles/staff";
import { deleteProfileImage } from "@/lib/profiles/images";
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

const WRITING = {
  summary: (value: unknown) => (typeof value === "string" && value.trim()) || null,
  biography: parseBiography,
  questions: parseQuestions,
};

/** "before" holds the text the writer started from. Refuse if someone has replaced it since. */
function checkNotReplaced(before: unknown, changes: Changes, profile: ArtistProfile) {
  if (before === undefined) return;
  const started = (typeof before === "object" && before !== null ? before : {}) as Record<string, unknown>;
  for (const name of ["summary", "biography", "questions"] as const) {
    if (changes[name] === undefined) continue;
    const read = WRITING[name];
    if (JSON.stringify(read(started[name])) !== JSON.stringify(read(profile[name]))) {
      throw new Refusal(409, `Someone else changed the ${name} after you opened it. Copy your text, reload the page and add it again.`);
    }
  }
}

// PATCH /api/admin/profiles/[id]
export async function PATCH(req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const { id } = await params;
    const { before: started, ...body } = await readBody(req);
    const changes = parseChanges(body);
    return changeProfile(id, async (tx, profile) => {
      checkNotReplaced(started, changes, profile);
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

// DELETE /api/admin/profiles/[id] — a draft made by mistake, with everything on it
export async function DELETE(_req: NextRequest, { params }: Context) {
  return staffRoute(async () => {
    const { id } = await params;
    const images = await changeProfile(id, async (tx, profile) => {
      if (profile.state === "PUBLISHED") throw new Refusal(409, "A published profile cannot be deleted");
      const found = await tx.profileImage.findMany({ where: { profileId: id }, select: { url: true } });
      await tx.artistProfile.delete({ where: { id } });
      return found;
    });
    await Promise.all(images.map((image) => deleteProfileImage(image.url)));
    return { id };
  });
}
