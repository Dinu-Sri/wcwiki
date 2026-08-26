import { NextRequest } from "next/server";
import { appError, appOkPrivate } from "@/lib/app-api";
import { revokeRefreshToken } from "@/lib/app-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => ({}));
    const refreshToken = String(body.refreshToken || "");
    if (refreshToken) {
      await revokeRefreshToken(refreshToken);
    }
    return appOkPrivate({ ok: true });
  } catch (error) {
    console.error("[app/auth/logout]", error);
    return appError("LOGOUT_FAILED", "Could not sign out.", 500);
  }
}
