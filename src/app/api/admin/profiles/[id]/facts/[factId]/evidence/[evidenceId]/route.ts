import { NextRequest } from "next/server";
import { changeProfile, findFact, recordChange, Refusal, returnToProposed, staffRoute } from "@/lib/profiles/staff";

type Context = { params: Promise<{ id: string; factId: string; evidenceId: string }> };

// DELETE /api/admin/profiles/[id]/facts/[factId]/evidence/[evidenceId]
export async function DELETE(_req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const { id, factId, evidenceId } = await params;
    return changeProfile(id, async (tx) => {
      const before = (await findFact(tx, id, factId)).evidence.find((item) => item.id === evidenceId);
      if (!before) throw new Refusal(404, "Evidence not found");
      await tx.factEvidence.delete({ where: { id: evidenceId } });
      await returnToProposed(tx, id, { id: factId });
      await recordChange(tx, { profileId: id, userId: user.id, action: "delete", target: `evidence:${evidenceId}`, before });
      return { id: evidenceId };
    });
  });
}
