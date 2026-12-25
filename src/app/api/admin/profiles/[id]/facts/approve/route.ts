import { NextRequest } from "next/server";
import { changeProfile, readBody, recordChange, Refusal, staffRoute, verdictOf, withEvidence } from "@/lib/profiles/staff";

// POST /api/admin/profiles/[id]/facts/approve — { seen }: approve every proposed fact that meets the rules
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return staffRoute(async (user) => {
    const { id } = await params;
    const { seen } = await readBody(req);
    return changeProfile(id, async (tx, profile) => {
      if (seen !== profile.updatedAt.toISOString()) {
        throw new Refusal(409, "This profile changed after you opened it. Check the facts again, then approve them.");
      }
      const proposed = await tx.profileFact.findMany({ where: { profileId: id, status: "PROPOSED" }, include: withEvidence });
      const ready = proposed.filter((fact) => verdictOf(fact, profile.kind).result !== "BLOCKED").map((fact) => fact.id);
      if (!ready.length) throw new Refusal(409, "No proposed fact has enough sources yet");
      await tx.profileFact.updateMany({ where: { id: { in: ready } }, data: { status: "APPROVED", approvedById: user.id, approvedAt: new Date() } });
      await recordChange(tx, { profileId: id, userId: user.id, action: "approve", target: "facts", after: { facts: ready } });
      return { id, approved: ready.length };
    });
  });
}
