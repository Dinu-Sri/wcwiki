import { NextRequest } from "next/server";
import { appError, appOkPrivate } from "@/lib/app-api";
import { issueAppSession, registerWithPassword } from "@/lib/app-auth";

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const result = await registerWithPassword({
      name: String(body.name || ""),
      email: String(body.email || ""),
      password: String(body.password || ""),
      username: body.username ? String(body.username) : undefined,
    });
    if ("error" in result && result.error) return result.error;
    const session = await issueAppSession(result.user!, req);
    return appOkPrivate(session, 201);
  } catch (error) {
    console.error("[app/auth/register]", error);
    return appError("REGISTER_FAILED", "Could not create the account.", 500);
  }
}
