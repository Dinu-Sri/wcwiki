import { NextRequest } from "next/server";
import { parseEvidence } from "@/lib/profiles/inputs";
import {
  changeProfile, findFact, findSource, readBody, recordChange, Refusal, returnToProposed, writerRoute,
} from "@/lib/profiles/staff";

// POST /api/admin/profiles/[id]/facts/[factId]/evidence
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string; factId: string }> }) {
  return writerRoute(req, async (user) => {
    const { id, factId } = await params;
    const data = parseEvidence(await readBody(req));
    return changeProfile(id, async (tx) => {
      await findFact(tx, id, factId);
      const source = await findSource(tx, id, data.sourceId);
      if (data.originalRecord && source.level !== "OFFICIAL") {
        throw new Refusal(400, "Only an official source can be the original record");
      }
      const evidence = await tx.factEvidence.create({ data: { ...data, factId } });
      await returnToProposed(tx, id, { id: factId });
      await recordChange(tx, { profileId: id, userId: user.id, via: user.via, action: "create", target: `evidence:${evidence.id}`, after: { ...data, factId } });
      return evidence;
    });
  }, 201);
}
