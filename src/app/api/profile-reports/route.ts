import { NextRequest, NextResponse } from "next/server";
import { parseReport, saveReport } from "@/lib/profiles/reports";
import { readBody, Refusal } from "@/lib/profiles/staff";

const visitorOf = (req: NextRequest) =>
  req.headers.get("cf-connecting-ip") ?? req.headers.get("x-forwarded-for")?.split(",")[0].trim() ?? "unknown";

// POST /api/profile-reports — open to everyone: { slug, kind, message, imageId?, name?, email? }
export async function POST(req: NextRequest) {
  try {
    return NextResponse.json({ data: await saveReport(parseReport(await readBody(req)), visitorOf(req)) }, { status: 201 });
  } catch (error) {
    if (error instanceof Refusal) return NextResponse.json({ error: error.message }, { status: error.status });
    throw error;
  }
}
