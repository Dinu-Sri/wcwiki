import { NextRequest, NextResponse } from "next/server";
import { auth } from "@/lib/auth";
import { db } from "@/lib/db";
import { memberRoute, readBody, Refusal, writerRoute } from "@/lib/profiles/staff";
import { readDetails, resolveCategory } from "@/lib/references";
import { deleteUpload } from "@/lib/storage";

interface RouteParams {
  params: Promise<{ id: string }>;
}

function isApprover(role?: string | null) {
  return role === "SUPER_ADMIN" || role === "APPROVER";
}

export async function PATCH(req: NextRequest, { params }: RouteParams) {
  const session = await auth();
  if (!session?.user?.id || !isApprover(session.user.role as string)) {
    return NextResponse.json({ error: "Forbidden" }, { status: 403 });
  }

  const { id } = await params;
  const body = await req.json();
  const action = typeof body.action === "string" ? body.action : "";

  const reference = await db.paintingReference.findUnique({ where: { id } });
  if (!reference) {
    return NextResponse.json({ error: "Reference not found" }, { status: 404 });
  }

  if (action === "approve") {
    const updated = await db.paintingReference.update({
      where: { id },
      data: {
        status: "APPROVED",
        rejectionReason: null,
        reviewedById: session.user.id,
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json({ data: updated });
  }

  if (action === "reject") {
    const reason =
      typeof body.reason === "string" && body.reason.trim()
        ? body.reason.trim().slice(0, 1000)
        : "This reference was not approved.";

    const updated = await db.paintingReference.update({
      where: { id },
      data: {
        status: "REJECTED",
        rejectionReason: reason,
        reviewedById: session.user.id,
        reviewedAt: new Date(),
      },
    });

    return NextResponse.json({ data: updated });
  }

  return NextResponse.json({ error: "Invalid action" }, { status: 400 });
}

// PUT /api/admin/painting-references/[id] — correct the words, place, date or credit of a photo
export async function PUT(req: NextRequest, { params }: RouteParams) {
  return writerRoute(req, async () => {
    const { id } = await params;
    const { category, ...details } = readDetails(await readBody(req), false);
    if (!category && !Object.keys(details).length) throw new Refusal(400, "Nothing to change");
    const { count } = await db.paintingReference.updateMany({
      where: { id },
      data: { ...details, ...(category && { categoryId: (await resolveCategory(category))?.id }) },
    });
    if (!count) throw new Refusal(404, "Reference not found");
    return { id };
  }, 200, "references");
}

// DELETE /api/admin/painting-references/[id] — main admins only, with the picture files
export async function DELETE(_req: NextRequest, { params }: RouteParams) {
  return memberRoute(async (user) => {
    const { role } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { role: true } });
    if (role !== "SUPER_ADMIN") throw new Refusal(403, "Only a main admin can delete a reference photo");
    const { id } = await params;
    const photo = await db.paintingReference.findUnique({ where: { id } });
    if (!photo || !(await db.paintingReference.deleteMany({ where: { id } })).count) {
      throw new Refusal(404, "This photo is already gone. Reload the page.");
    }
    await Promise.all([photo.previewUrl, photo.thumbnailUrl].map(deleteUpload));
    return { id, title: photo.title };
  });
}
