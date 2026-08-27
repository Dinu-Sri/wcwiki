import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";

export async function GET(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  try {
    const rows = await db.notification.findMany({
      where: { userId: auth.id },
      orderBy: { createdAt: "desc" },
      take: 40,
    });
    return appOkPrivate(
      rows.map((row) => ({
        id: row.id,
        type: row.type,
        message: row.message,
        link: row.link,
        read: row.read,
        createdAt: row.createdAt.toISOString(),
      }))
    );
  } catch (error) {
    console.error("[app/me/notifications]", error);
    return appError("NOTIFICATIONS_UNAVAILABLE", "Could not load notifications.", 500);
  }
}

export async function PATCH(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  try {
    await db.notification.updateMany({
      where: { userId: auth.id, read: false },
      data: { read: true },
    });
    return appOkPrivate({ ok: true });
  } catch (error) {
    console.error("[app/me/notifications PATCH]", error);
    return appError("NOTIFICATIONS_UNAVAILABLE", "Could not update notifications.", 500);
  }
}
