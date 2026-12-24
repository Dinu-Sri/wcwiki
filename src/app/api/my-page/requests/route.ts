import { NextRequest } from "next/server";
import { ownerRoute } from "@/lib/profiles/owner";
import { sendRequest } from "@/lib/profiles/requests";
import { readBody } from "@/lib/profiles/staff";

// POST /api/my-page/requests — { kind: "NEW_FACT", factKind, value, message?, proofUrl? } or { kind: "DISPUTE", factId, message, proofUrl? }
export async function POST(req: NextRequest) {
  return ownerRoute(async (owner) => sendRequest(owner, await readBody(req)), 201);
}
