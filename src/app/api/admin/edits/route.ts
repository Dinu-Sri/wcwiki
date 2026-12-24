import { auth } from "@/lib/auth";
import { isManagedArtist, managedArtistAnswer } from "@/lib/profiles/managed";
import { db } from "@/lib/db";
import { syncArtist, syncPainting, syncArticle } from "@/lib/search/sync";
import { parseEdit } from "@/lib/editable-fields";
import { NextRequest, NextResponse } from "next/server";

export async function GET() {
  const session = await auth();
  if (
    !session?.user ||
    (session.user.role !== "SUPER_ADMIN" && session.user.role !== "APPROVER")
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const edits = await db.editHistory.findMany({
    where: { status: "PENDING" },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, email: true, image: true } },
    },
  });

  return NextResponse.json(edits);
}

export async function PATCH(req: NextRequest) {
  const session = await auth();
  if (
    !session?.user ||
    (session.user.role !== "SUPER_ADMIN" && session.user.role !== "APPROVER")
  ) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { editId, action } = await req.json();

  if (!editId || !action) {
    return NextResponse.json(
      { error: "editId and action are required" },
      { status: 400 }
    );
  }

  if (action !== "APPROVED" && action !== "REJECTED") {
    return NextResponse.json({ error: "Invalid action" }, { status: 400 });
  }

  const edit = await db.editHistory.findUnique({ where: { id: editId } });
  if (!edit || edit.status !== "PENDING") {
    return NextResponse.json(
      { error: "Edit not found or already processed" },
      { status: 404 }
    );
  }

  // If approved, apply the change to the entity
  if (action === "APPROVED") {
    if (edit.entityType === "ARTIST" && (await isManagedArtist(edit.entityId))) return managedArtistAnswer();
    const parsed = parseEdit(edit.entityType, edit.field, edit.newValue);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    const updateData = { [edit.field]: parsed.value };

    switch (edit.entityType) {
      case "ARTIST":
        await db.artist.update({
          where: { id: edit.entityId },
          data: updateData,
        });
        break;
      case "PAINTING":
        await db.painting.update({
          where: { id: edit.entityId },
          data: updateData,
        });
        break;
      case "ARTICLE":
        await db.article.update({
          where: { id: edit.entityId },
          data: updateData,
        });
        break;
    }

    // Sync to MeiliSearch after approval
    try {
      switch (edit.entityType) {
        case "ARTIST":
          await syncArtist(edit.entityId);
          break;
        case "PAINTING":
          await syncPainting(edit.entityId);
          break;
        case "ARTICLE":
          await syncArticle(edit.entityId);
          break;
      }
    } catch (err) {
      console.error(`Failed to sync ${edit.entityType} ${edit.entityId} to MeiliSearch:`, err);
    }
  }

  const updated = await db.editHistory.update({
    where: { id: editId },
    data: {
      status: action,
      reviewedById: session.user.id,
      reviewedAt: new Date(),
    },
  });

  return NextResponse.json(updated);
}
