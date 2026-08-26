import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, serializeReference } from "@/lib/app-api";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const { id } = await params;
    const reference = await db.paintingReference.findFirst({
      where: {
        status: "APPROVED",
        OR: [{ id }, { slug: id }],
      },
      include: { category: { select: { id: true, name: true, slug: true } } },
    });

    if (!reference) {
      return appError("REFERENCE_NOT_FOUND", "This painting reference was not found.", 404);
    }

    return appOk(serializeReference(reference));
  } catch (error) {
    console.error("[app/references/:id]", error);
    return appError("REFERENCE_UNAVAILABLE", "Could not load this painting reference.", 500);
  }
}
