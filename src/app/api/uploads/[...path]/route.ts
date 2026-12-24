import { NextRequest, NextResponse } from "next/server";
import fs from "fs/promises";
import { resolvePublicUpload } from "@/lib/public-uploads";

export async function GET(
  req: NextRequest,
  { params }: { params: Promise<{ path: string[] }> }
) {
  const { path: pathParts } = await params;
  const upload = resolvePublicUpload(process.env.UPLOAD_DIR || "./uploads", pathParts);
  if (!upload) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  try {
    const data = await fs.readFile(upload.filePath);

    return new NextResponse(data, {
      headers: {
        "Content-Type": upload.contentType,
        "X-Content-Type-Options": "nosniff",
        // Artists may ask us to remove a profile image, so copies elsewhere must expire soon.
        "Cache-Control": pathParts[0] === "profiles" ? "public, max-age=3600" : "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }
}
