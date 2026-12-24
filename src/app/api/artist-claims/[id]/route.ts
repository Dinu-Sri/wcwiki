import { NextRequest } from "next/server";
import { approveClaim, declineClaim, endVerification } from "@/lib/profiles/claims";
import { requiredText } from "@/lib/profiles/inputs";
import { readBody, Refusal, staffRoute } from "@/lib/profiles/staff";

type Context = { params: Promise<{ id: string }> };

// PATCH /api/artist-claims/[id] — staff only: { action: "approve" } or { action: "decline", note }
export async function PATCH(req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const { id } = await params;
    const body = await readBody(req);
    if (body.action === "approve") return approveClaim(id, user.id);
    if (body.action !== "decline") throw new Refusal(400, "Approve or decline the claim");
    const note = requiredText(body, "note", "The reason", 1000);
    if (note.length < 10) throw new Refusal(400, "Write a reason of at least 10 characters. The person will read it.");
    return declineClaim(id, user.id, note);
  });
}

// DELETE /api/artist-claims/[id] — staff only: { reason }. Ends the verification that this claim gave
export async function DELETE(req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const reason = requiredText(await readBody(req), "reason", "The reason", 1000);
    return { id: (await endVerification((await params).id, user.id, reason)).id };
  });
}
