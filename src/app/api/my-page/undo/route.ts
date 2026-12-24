import { NextRequest } from "next/server";
import { ownerRoute, undoChange } from "@/lib/profiles/owner";
import { readBody } from "@/lib/profiles/staff";

// POST /api/my-page/undo — { changeId }
export async function POST(req: NextRequest) {
  return ownerRoute(async ({ profileId, userId }) => undoChange(profileId, userId, (await readBody(req)).changeId, userId));
}
