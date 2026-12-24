import { NextRequest } from "next/server";
import { answerReport } from "@/lib/profiles/reports";
import { readBody, staffRoute } from "@/lib/profiles/staff";

// PATCH /api/admin/profile-reports/[id] — { action }: "close" for a mistake, "keep" or "remove" for an image
export async function PATCH(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return staffRoute(async (user) => answerReport((await params).id, user.id, (await readBody(req)).action));
}
