import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate, serializeReference } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";

export async function GET(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  try {
    const saves = await db.referenceSave.findMany({
      where: { userId: auth.id },
      orderBy: { createdAt: "desc" },
      include: {
        reference: {
          include: { category: { select: { id: true, name: true, slug: true } } },
        },
      },
    });

    return appOkPrivate(
      saves
        .filter((save) => save.reference.status === "APPROVED")
        .map((save) => serializeReference(save.reference))
    );
  } catch (error) {
    console.error("[app/me/saves]", error);
    return appError("SAVES_UNAVAILABLE", "Could not load saved references.", 500);
  }
}
