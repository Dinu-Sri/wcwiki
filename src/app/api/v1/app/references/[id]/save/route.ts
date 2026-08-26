import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";

async function resolveApprovedReference(idOrSlug: string) {
  return db.paintingReference.findFirst({
    where: {
      status: "APPROVED",
      OR: [{ id: idOrSlug }, { slug: idOrSlug }],
    },
    select: { id: true },
  });
}

export async function POST(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const { id } = await params;

  const reference = await resolveApprovedReference(id);
  if (!reference) {
    return appError("REFERENCE_NOT_FOUND", "This painting reference was not found.", 404);
  }

  const existing = await db.referenceSave.findUnique({
    where: { userId_referenceId: { userId: auth.id, referenceId: reference.id } },
  });

  if (!existing) {
    await db.$transaction([
      db.referenceSave.create({
        data: { userId: auth.id, referenceId: reference.id },
      }),
      db.paintingReference.update({
        where: { id: reference.id },
        data: { saveCount: { increment: 1 } },
      }),
    ]);
  }

  return appOkPrivate({ saved: true });
}

export async function DELETE(
  req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;
  const { id } = await params;

  const reference = await resolveApprovedReference(id);
  if (!reference) {
    return appError("REFERENCE_NOT_FOUND", "This painting reference was not found.", 404);
  }

  const existing = await db.referenceSave.findUnique({
    where: { userId_referenceId: { userId: auth.id, referenceId: reference.id } },
  });

  if (existing) {
    await db.$transaction([
      db.referenceSave.delete({ where: { id: existing.id } }),
      db.paintingReference.update({
        where: { id: reference.id },
        data: { saveCount: { decrement: 1 } },
      }),
    ]);
  }

  return appOkPrivate({ saved: false });
}
