import { NextRequest } from "next/server";
import { parseSource, SOURCE_FIELDS } from "@/lib/profiles/inputs";
import {
  changeProfile, findSource, readBody, recordChange, Refusal, returnToProposed, staffRoute, writerRoute,
} from "@/lib/profiles/staff";
import { sourceIdsIn } from "@/lib/profiles/text";

type Context = { params: Promise<{ id: string; sourceId: string }> };

// PATCH /api/admin/profiles/[id]/sources/[sourceId]
export async function PATCH(req: NextRequest, { params }: Context) {
  return writerRoute(req, async (user) => {
    const { id, sourceId } = await params;
    const body = await readBody(req);
    return changeProfile(id, async (tx) => {
      const before = await findSource(tx, id, sourceId);
      const current = Object.fromEntries(SOURCE_FIELDS.map((name) => [name, before[name]]));
      const data = parseSource({ ...current, readAt: before.readAt.toISOString(), ...body });
      const source = await tx.profileSource.update({ where: { id: sourceId }, data });
      await returnToProposed(tx, id, { evidence: { some: { sourceId } } });
      await recordChange(tx, { profileId: id, userId: user.id, via: user.via, action: "update", target: `source:${sourceId}`, before, after: data });
      return source;
    });
  });
}

// DELETE /api/admin/profiles/[id]/sources/[sourceId]
export async function DELETE(_req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const { id, sourceId } = await params;
    return changeProfile(id, async (tx, profile) => {
      const before = await findSource(tx, id, sourceId);
      const written = JSON.stringify([profile.summary, profile.biography, profile.questions]);
      if (sourceIdsIn(written).includes(sourceId)) {
        throw new Refusal(409, "The text uses this source. Remove it from the text first.");
      }
      await returnToProposed(tx, id, { evidence: { some: { sourceId } } });
      await tx.profileSource.delete({ where: { id: sourceId } });
      await recordChange(tx, { profileId: id, userId: user.id, action: "delete", target: `source:${sourceId}`, before });
      return { id: sourceId };
    });
  });
}
