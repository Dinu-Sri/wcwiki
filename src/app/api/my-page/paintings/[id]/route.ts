import { NextRequest } from "next/server";
import { changePainting, ownerRoute, removePainting } from "@/lib/profiles/owner";
import { readBody } from "@/lib/profiles/staff";

type Context = { params: Promise<{ id: string }> };

// PATCH /api/my-page/paintings/[id] — the details, or { cover: boolean }, or { move: "earlier" | "later" }
export async function PATCH(req: NextRequest, { params }: Context) {
  return ownerRoute(async (owner) => changePainting(owner, (await params).id, await readBody(req)));
}

// DELETE /api/my-page/paintings/[id]
export async function DELETE(_req: NextRequest, { params }: Context) {
  return ownerRoute(async (owner) => removePainting(owner, (await params).id));
}
