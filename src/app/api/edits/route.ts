import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { syncArtist, syncPainting, syncArticle } from "@/lib/search/sync";
import { parseEdit } from "@/lib/editable-fields";
import { isManagedArtist, managedArtistAnswer } from "@/lib/profiles/managed";
import { canViewArticle, isReviewer } from "@/lib/content-visibility";
import { NextRequest, NextResponse } from "next/server";

// Submit an edit proposal
export async function POST(req: NextRequest) {
  const session = await auth();
  if (!session?.user) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  // Only EDITOR+ can submit edits
  const allowedRoles = ["EDITOR", "APPROVER", "SUPER_ADMIN"];
  if (!allowedRoles.includes(session.user.role as string)) {
    return NextResponse.json(
      { error: "You need EDITOR role or above to submit edits" },
      { status: 403 }
    );
  }

  const { entityType, entityId, edits } = await req.json();

  if (!entityType || !entityId || !edits || !Array.isArray(edits)) {
    return NextResponse.json(
      { error: "entityType, entityId, and edits[] are required" },
      { status: 400 }
    );
  }

  const validTypes = ["ARTIST", "PAINTING", "ARTICLE"];
  if (!validTypes.includes(entityType)) {
    return NextResponse.json({ error: "Invalid entityType" }, { status: 400 });
  }

  if (entityType === "ARTIST" && (await isManagedArtist(String(entityId)))) return managedArtistAnswer();

  // APPROVER and SUPER_ADMIN edits are auto-approved
  const autoApprove =
    session.user.role === "APPROVER" || session.user.role === "SUPER_ADMIN";

  const changes: { field: string; oldValue: string | null; newValue: string | null; value: unknown }[] = [];
  for (const edit of edits) {
    if (!edit?.field) continue;
    // Skip if no actual change
    if (edit.oldValue === edit.newValue) continue;
    const parsed = parseEdit(entityType, edit.field, edit.newValue);
    if (!parsed.ok) {
      return NextResponse.json({ error: parsed.error }, { status: 400 });
    }
    changes.push({
      field: edit.field,
      oldValue: typeof edit.oldValue === "string" ? edit.oldValue : null,
      newValue: edit.newValue ?? null,
      value: parsed.value,
    });
  }

  const created = [];

  for (const edit of changes) {

    const record = await db.editHistory.create({
      data: {
        entityType,
        entityId,
        field: edit.field,
        oldValue: edit.oldValue,
        newValue: edit.newValue,
        status: autoApprove ? "APPROVED" : "PENDING",
        userId: session.user.id,
        ...(autoApprove
          ? { reviewedById: session.user.id, reviewedAt: new Date() }
          : {}),
      },
    });

    // If auto-approved, apply immediately
    if (autoApprove) {
      const updateData = { [edit.field]: edit.value };

      switch (entityType) {
        case "ARTIST":
          await db.artist.update({
            where: { id: entityId },
            data: updateData,
          });
          break;
        case "PAINTING":
          await db.painting.update({
            where: { id: entityId },
            data: updateData,
          });
          break;
        case "ARTICLE":
          await db.article.update({
            where: { id: entityId },
            data: updateData,
          });
          break;
      }
    }

    created.push(record);
  }

  // Sync to MeiliSearch after auto-approved edits
  if (autoApprove && created.length > 0) {
    try {
      switch (entityType) {
        case "ARTIST":
          await syncArtist(entityId);
          break;
        case "PAINTING":
          await syncPainting(entityId);
          break;
        case "ARTICLE":
          await syncArticle(entityId);
          break;
      }
    } catch (err) {
      console.error(`Failed to sync ${entityType} ${entityId} to MeiliSearch:`, err);
    }
  }

  return NextResponse.json(
    {
      submitted: created.length,
      autoApproved: autoApprove,
      edits: created,
    },
    { status: 201 }
  );
}

// Get edit history for an entity
export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const entityType = searchParams.get("entityType");
  const entityId = searchParams.get("entityId");

  if (!entityType || !entityId) {
    return NextResponse.json(
      { error: "entityType and entityId are required" },
      { status: 400 }
    );
  }

  if (entityType !== "ARTIST" && entityType !== "PAINTING" && entityType !== "ARTICLE") {
    return NextResponse.json({ error: "Invalid entityType" }, { status: 400 });
  }

  const viewer = (await auth())?.user;

  if (entityType === "ARTICLE") {
    const article = await db.article.findUnique({
      where: { id: entityId },
      select: { status: true, authorId: true },
    });
    if (!article || !canViewArticle(article, viewer)) return NextResponse.json([]);
  }

  // Reviewers see everything, contributors also see their own proposals,
  // and everyone else sees approved changes only.
  const visibility = isReviewer(viewer)
    ? {}
    : { OR: [{ status: "APPROVED" as const }, ...(viewer?.id ? [{ userId: viewer.id }] : [])] };

  const history = await db.editHistory.findMany({
    where: { entityType, entityId, ...visibility },
    orderBy: { createdAt: "desc" },
    include: {
      user: { select: { id: true, name: true, image: true } },
      reviewedBy: { select: { id: true, name: true } },
    },
  });

  return NextResponse.json(history);
}
