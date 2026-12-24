import { FactStatus, type Prisma } from "@prisma/client";
import { NextRequest } from "next/server";
import {
  changeProfile, findFact, readBody, recordChange, Refusal, returnToProposed, staffRoute, writerRoute, verdictOf,
} from "@/lib/profiles/staff";
import { parseFactValue } from "@/lib/profiles/values";

type Context = { params: Promise<{ id: string; factId: string }> };

// PATCH /api/admin/profiles/[id]/facts/[factId] — one of { value }, { position } or { status }.
// Approving also needs { seen }: the updatedAt of the profile the reviewer was looking at.
export async function PATCH(req: NextRequest, { params }: Context) {
  return writerRoute(req, async (user) => {
    const { id, factId } = await params;
    const body = await readBody(req);
    const [field, ...more] = Object.keys(body).filter((name) => name !== "seen");
    if (more.length || !["value", "position", "status"].includes(field)) {
      throw new Refusal(400, "Change the value, the position or the status, one at a time");
    }

    return changeProfile(id, async (tx, profile) => {
      const fact = await findFact(tx, id, factId);
      let data: Prisma.ProfileFactUncheckedUpdateInput;

      if (field === "value") {
        const parsed = parseFactValue(fact.kind, body.value);
        if (!parsed.ok) throw new Refusal(400, parsed.error);
        await returnToProposed(tx, id, { id: factId });
        data = { value: parsed.value };
      } else if (field === "position") {
        const position = body.position;
        if (typeof position !== "number" || !Number.isInteger(position) || position < 0 || position > 1000) {
          throw new Refusal(400, "The position is not valid");
        }
        data = { position };
      } else {
        const status = Object.values(FactStatus).find((item) => item === body.status);
        if (!status) throw new Refusal(400, "The status is not valid");
        if (user.via && status !== "REJECTED") throw new Refusal(403, "Only a person can approve a fact or bring one back");
        if (status === "APPROVED") {
          if (body.seen !== profile.updatedAt.toISOString()) {
            throw new Refusal(409, "This profile changed after you opened it. Check the fact again, then approve it.");
          }
          const verdict = verdictOf(fact, profile.kind);
          if (verdict.result === "BLOCKED") throw new Refusal(409, "This fact needs more sources", verdict.reasons);
          data = { status, approvedById: user.id, approvedAt: new Date() };
        } else {
          data = { status, approvedById: null, approvedAt: null };
        }
      }

      const saved = await tx.profileFact.update({ where: { id: factId }, data });
      await recordChange(tx, {
        profileId: id, userId: user.id, via: user.via, action: "update", target: `fact:${factId}`,
        before: { value: fact.value, position: fact.position, status: fact.status },
        after: { value: saved.value, position: saved.position, status: saved.status },
      });
      return saved;
    });
  });
}

// DELETE /api/admin/profiles/[id]/facts/[factId]
export async function DELETE(_req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const { id, factId } = await params;
    return changeProfile(id, async (tx) => {
      const before = await findFact(tx, id, factId);
      await tx.profileFact.delete({ where: { id: factId } });
      await recordChange(tx, { profileId: id, userId: user.id, action: "delete", target: `fact:${factId}`, before });
      return { id: factId };
    });
  });
}
