import { NextRequest } from "next/server";
import { listClaims, sendClaim } from "@/lib/profiles/claims";
import { memberRoute, readBody, staffRoute } from "@/lib/profiles/staff";

// POST /api/artist-claims — { artistId, proof, proofUrl, correction?, message?, confirmed: true }
export async function POST(req: NextRequest) {
  return memberRoute(async (user) => sendClaim(await readBody(req), user.id), 201);
}

// GET /api/artist-claims — staff only: open claims, or with ?answered=true the last 100 answered
export async function GET(req: NextRequest) {
  return staffRoute(() => listClaims(req.nextUrl.searchParams.get("answered") === "true"));
}
