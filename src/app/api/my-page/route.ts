import { NextRequest } from "next/server";
import { allowOnly } from "@/lib/profiles/inputs";
import { loadMyPage, ownerRoute, savePart } from "@/lib/profiles/owner";
import { readBody } from "@/lib/profiles/staff";

// GET /api/my-page — the page that the signed-in artist keeps
export async function GET() {
  return ownerRoute(loadMyPage);
}

// PATCH /api/my-page — { part, before }: "before" is the part they started from
export async function PATCH(req: NextRequest) {
  return ownerRoute(async (owner) => {
    const body = await readBody(req);
    allowOnly(body, ["part", "before"]);
    return savePart(owner, body.part, body.before);
  });
}
