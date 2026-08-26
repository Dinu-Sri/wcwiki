import { NextRequest } from "next/server";
import { appError, appOkPrivate } from "@/lib/app-api";
import { rotateRefreshToken } from "@/lib/app-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const refreshToken = String(body.refreshToken || "");
    if (!refreshToken) {
      return appError("INVALID_INPUT", "refreshToken is required.", 400);
    }
    const session = await rotateRefreshToken(refreshToken, req);
    if (!session) {
      return appError("INVALID_REFRESH_TOKEN", "Sign in again.", 401);
    }
    return appOkPrivate(session);
  } catch (error) {
    console.error("[app/auth/refresh]", error);
    return appError("REFRESH_FAILED", "Could not refresh the session.", 500);
  }
}
