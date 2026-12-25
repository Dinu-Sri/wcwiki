import { NextRequest, NextResponse } from "next/server";
import { loadPublished } from "@/lib/profiles/load";
import { profilePdf } from "@/lib/profiles/pdf";
import { pageVersion } from "@/lib/profiles/share";
import { kept } from "@/lib/profiles/share-files";

// GET /api/artists/[slug]/pdf — the page as an A4 document
export async function GET(_req: NextRequest, { params }: { params: Promise<{ slug: string }> }) {
  const page = await loadPublished((await params).slug);
  if (!page) return NextResponse.json({ error: "Not found" }, { status: 404 });
  const data = await kept(page.slug, pageVersion(page), "pdf", () => profilePdf(page));
  return new NextResponse(new Uint8Array(data), {
    headers: {
      "Content-Type": "application/pdf",
      "Content-Disposition": `attachment; filename="${page.slug.replace(/[^\w-]/g, "-")}.pdf"`,
      "Cache-Control": "public, max-age=3600",
      // Search engines should show the page itself.
      "X-Robots-Tag": "noindex",
    },
  });
}
