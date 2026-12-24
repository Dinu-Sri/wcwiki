import { NextRequest } from "next/server";
import { undoChange } from "@/lib/profiles/owner";
import { readBody, staffRoute } from "@/lib/profiles/staff";

// POST /api/admin/profiles/[id]/undo — { changeId }: undo a change that the verified artist made
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return staffRoute(async (user) => undoChange((await params).id, user.id, (await readBody(req)).changeId));
}
