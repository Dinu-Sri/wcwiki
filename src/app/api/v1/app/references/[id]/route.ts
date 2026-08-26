import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOk, serializeReference } from "@/lib/app-api";
import { getAppUserId } from "@/lib/app-auth";

export async function GET(
  req: NextRequest,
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

    const userId = await getAppUserId(req);
    let saved = false;
    if (userId) {
      const existing = await db.referenceSave.findUnique({
        where: { userId_referenceId: { userId, referenceId: reference.id } },
        select: { id: true },
      });
      saved = Boolean(existing);
    }

    return appOk({ ...serializeReference(reference), saved });
  } catch (error) {
    console.error("[app/references/:id]", error);
    return appError("REFERENCE_UNAVAILABLE", "Could not load this painting reference.", 500);
  }
}
