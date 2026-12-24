import { NextRequest } from "next/server";
import { addPainting, ownerRoute } from "@/lib/profiles/owner";

// POST /api/my-page/paintings — form data: file, title, year, note (size and medium), permission "yes"
export async function POST(req: NextRequest) {
  return ownerRoute(async (owner) => addPainting(owner, await req.formData().catch(() => null)), 201);
}
