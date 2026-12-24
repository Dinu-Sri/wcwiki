import { db } from "@/lib/db";
import { staffRoute } from "@/lib/profiles/staff";

// GET /api/admin/profile-reports — open reports, oldest first
export async function GET() {
  return staffRoute(async () => {
    const reports = await db.profileReport.findMany({
      where: { status: "OPEN" },
      orderBy: { createdAt: "asc" },
      take: 200,
      select: {
        id: true, kind: true, message: true, name: true, email: true, imageId: true, createdAt: true, profile: { select: { id: true, name: true } },
      },
    });
    const images = await db.profileImage.findMany({
      where: { id: { in: reports.flatMap((report) => report.imageId ?? []) } }, select: { id: true, title: true, url: true, hiddenAt: true },
    });
    return reports.map(({ imageId, ...report }) => ({ ...report, image: images.find((image) => image.id === imageId) ?? null }));
  });
}
