import { NextRequest } from "next/server";
import { loadOwner } from "@/lib/profiles/owner";
import { staffRoute } from "@/lib/profiles/staff";

// GET /api/admin/profiles/[id]/owner — who keeps this page and their last changes, or null
export async function GET(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return staffRoute(async () => loadOwner((await params).id));
}
