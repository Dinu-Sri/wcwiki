import { NextRequest } from "next/server";
import { appError, appOkPrivate } from "@/lib/app-api";
import { issueAppSession, loginWithGoogleIdToken } from "@/lib/app-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const idToken = String(body.idToken || "");
    if (!idToken) {
      return appError("INVALID_INPUT", "Google idToken is required.", 400);
    }
    const result = await loginWithGoogleIdToken(idToken);
    if ("error" in result && result.error) return result.error;
    const session = await issueAppSession(result.user!, req);
    return appOkPrivate(session);
  } catch (error) {
    console.error("[app/auth/google]", error);
    return appError("GOOGLE_LOGIN_FAILED", "Could not sign in with Google.", 500);
  }
}
