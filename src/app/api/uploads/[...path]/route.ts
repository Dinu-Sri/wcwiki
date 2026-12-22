import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import { resolvePublicUpload } from "@/lib/public-uploads";

const UPLOAD_DIR = process.env.UPLOAD_DIR || "./uploads";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: pathParts } = await params;
  const upload = resolvePublicUpload(UPLOAD_DIR, pathParts);
  if (!upload) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const data = await fs.readFile(upload.filePath);

    return new NextResponse(data, {
      headers: {
        "Content-Type": upload.contentType,
        "X-Content-Type-Options": "nosniff",
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
