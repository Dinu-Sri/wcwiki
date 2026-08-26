import { NextRequest } from "next/server";
import { appError, appOkPrivate } from "@/lib/app-api";
import { issueAppSession, loginWithPassword } from "@/lib/app-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await loginWithPassword(String(body.email || ""), String(body.password || ""));
    if ("error" in result && result.error) return result.error;
    const session = await issueAppSession(result.user!, req);
    return appOkPrivate(session);
  } catch (error) {
    console.error("[app/auth/login]", error);
    return appError("LOGIN_FAILED", "Could not sign in.", 500);
  }
}
