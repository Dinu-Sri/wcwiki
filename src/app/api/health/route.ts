import { statfs } from "fs/promises";
import { NextResponse } from "next/server";
import { db } from "@/lib/db";
import { meili } from "@/lib/search/client";

export const dynamic = "force-dynamic";

const MIN_FREE_BYTES = 500 * 1024 * 1024;

async function passes(check: () => Promise<boolean>) {
  const timeout = new Promise<boolean>((resolve) => setTimeout(() => resolve(false), 3000));
  return Promise.race([check().catch(() => false), timeout]);
}

/** 503 only when the site cannot work. Search or disk trouble is reported as "degraded". */
export async function GET() {
  const [database, search, disk] = await Promise.all([
    passes(async () => (await db.$queryRaw`SELECT 1`, true)),
    passes(async () => (await meili.health()).status === "available"),
    passes(async () => {
      const { bavail, bsize } = await statfs(process.env.UPLOAD_DIR || ".");
      return bavail * bsize > MIN_FREE_BYTES;
    }),
  ]);
  const status = !database ? "down" : search && disk ? "ok" : "degraded";
  return NextResponse.json(
    { status, checks: { database, search, disk }, version: process.env.GIT_SHA || null },
    { status: database ? 200 : 503, headers: { "Cache-Control": "no-store" } }
  );
}
