import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { memberRoute, Refusal } from "@/lib/profiles/staff";
import { removePainting } from "@/lib/search/sync";

// DELETE /api/admin/paintings/[id] — main admins only. The picture file stays in the media library.
export async function DELETE(_req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return memberRoute(async (user) => {
    const { role } = await db.user.findUniqueOrThrow({ where: { id: user.id }, select: { role: true } });
    if (role !== "SUPER_ADMIN") throw new Refusal(403, "Only a main admin can delete a painting");

    const { id } = await params;
    const painting = await db.painting.findUnique({ where: { id }, select: { id: true, title: true } });
    if (!painting || !(await db.painting.deleteMany({ where: { id } })).count) {
      throw new Refusal(404, "This painting is already gone. Reload the page.");
    }

    let searchUpdated = true;
    try {
      await removePainting(id);
    } catch (error) {
      console.error(`Failed to remove painting ${id} from search:`, error);
      searchUpdated = false;
    }
    return { ...painting, searchUpdated };
  });
}
