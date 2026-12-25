import { NextRequest } from "next/server";
import { parseSource } from "@/lib/profiles/inputs";
import { changeProfile, readBody, recordChange, writerRoute } from "@/lib/profiles/staff";

// POST /api/admin/profiles/[id]/sources
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return writerRoute(req, async (user) => {
    const { id } = await params;
    const data = parseSource(await readBody(req));
    return changeProfile(id, async (tx) => {
      const source = await tx.profileSource.create({ data: { ...data, profileId: id } });
      await recordChange(tx, { profileId: id, userId: user.id, via: user.via, action: "create", target: `source:${source.id}`, after: data });
      return source;
    });
  }, 201);
}
