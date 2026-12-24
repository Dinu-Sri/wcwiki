import { NextRequest } from "next/server";
import { answerRequest } from "@/lib/profiles/requests";
import { readBody, staffRoute } from "@/lib/profiles/staff";

// PATCH /api/admin/artist-requests/[id] — { action: "accept" | "decline", answer }
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return staffRoute(async (user) => answerRequest((await params).id, user.id, await readBody(req)));
}
