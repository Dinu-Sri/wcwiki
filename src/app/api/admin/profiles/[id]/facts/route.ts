import type { FactKind } from "@prisma/client";
import { NextRequest } from "next/server";
import { changeProfile, readBody, recordChange, Refusal, writerRoute } from "@/lib/profiles/staff";
import { parseFactValue } from "@/lib/profiles/values";

// POST /api/admin/profiles/[id]/facts
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return writerRoute(req, async (user) => {
    const { id } = await params;
    const body = await readBody(req);
    const kind = String(body.kind) as FactKind;
    const parsed = parseFactValue(kind, body.value);
    if (!parsed.ok) throw new Refusal(400, parsed.error);
    const data = { kind, value: parsed.value };
    return changeProfile(id, async (tx) => {
      const fact = await tx.profileFact.create({ data: { ...data, profileId: id } });
      await recordChange(tx, { profileId: id, userId: user.id, via: user.via, action: "create", target: `fact:${fact.id}`, after: data });
      return fact;
    });
  }, 201);
}
