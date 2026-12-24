import { NextRequest } from "next/server";
import { publishProfile, takeDownProfile } from "@/lib/profiles/publish";
import { readBody, Refusal, staffRoute } from "@/lib/profiles/staff";

type Context = { params: Promise<{ id: string }> };

// POST /api/admin/profiles/[id]/publish — { seen }: the updatedAt of the profile the reviewer was looking at
export async function POST(req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => publishProfile((await params).id, user.id, (await readBody(req)).seen));
}

// DELETE /api/admin/profiles/[id]/publish — { reason }: take the page down
export async function DELETE(req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const { reason } = await readBody(req);
    if (typeof reason !== "string" || !reason.trim() || reason.length > 1000) throw new Refusal(400, "Say why you take it down");
    return takeDownProfile((await params).id, user.id, reason.trim());
  });
}
