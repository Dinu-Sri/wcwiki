import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { Refusal, writerRoute } from "@/lib/profiles/staff";
import { generateReferenceShortCode, readDetails, resolveCategory } from "@/lib/references";
import { generateSlug } from "@/lib/slug";
import { deleteUpload, uploadReferenceImage } from "@/lib/storage";

const MAX_FILE_SIZE = 10 * 1024 * 1024;

// GET /api/admin/painting-references — every photo, to see what is already there
export async function GET(req: NextRequest) {
  return writerRoute(req, async () => {
    const photos = await db.paintingReference.findMany({
      orderBy: { createdAt: "desc" },
      select: { id: true, title: true, slug: true, status: true, attributionName: true, country: true, city: true, category: { select: { name: true } } },
    });
    return photos.map(({ attributionName, category, ...photo }) => ({ ...photo, credit: attributionName, category: category?.name ?? null }));
  }, 200, "references");
}

function detailsIn(form: FormData) {
  try {
    const details: unknown = JSON.parse(String(form.get("details")));
    if (typeof details === "object" && details && !Array.isArray(details)) return details as Record<string, unknown>;
  } catch { /* answered below */ }
  throw new Refusal(400, "details must be a JSON object");
}

// POST /api/admin/painting-references — publish one photo at once, credited to the person who took it
export async function POST(req: NextRequest) {
  return writerRoute(req, async (user) => {
    const form = await req.formData().catch(() => { throw new Refusal(400, "Send a form with file and details"); });
    const file = form.get("file");
    if (!(file instanceof File)) throw new Refusal(400, "Add the photo as file");
    if (file.size > MAX_FILE_SIZE) throw new Refusal(400, "The photo is larger than 10 MB");
    const { category, title, ...details } = readDetails(detailsIn(form), true);

    // A tool that lost the answer sends the same photo again.
    const same = await db.paintingReference.findFirst({
      where: { title: { equals: title, mode: "insensitive" }, attributionName: details.attributionName },
      select: { slug: true },
    });
    if (same) throw new Refusal(409, `This person already has a photo with this title: ${same.slug}`);

    const slug = await generateSlug(title!, "paintingReference");
    const saved = await uploadReferenceImage(Buffer.from(await file.arrayBuffer()), `${slug}.jpg`)
      .catch(() => { throw new Refusal(400, "This file could not be read as an image"); });
    try {
      return await db.paintingReference.create({
        data: {
          ...details,
          title: title!,
          slug,
          shortCode: await generateReferenceShortCode(),
          categoryId: (await resolveCategory(category!))?.id,
          previewUrl: saved.preview.url,
          thumbnailUrl: saved.thumbnail.url,
          width: saved.preview.width,
          height: saved.preview.height,
          size: saved.preview.size + saved.thumbnail.size,
          format: saved.preview.format,
          status: "APPROVED",
          submittedById: user.id,
          reviewedById: user.id,
          reviewedAt: new Date(),
        },
        select: { id: true, title: true, slug: true, shortCode: true, attributionName: true },
      });
    } catch (error) {
      await Promise.all([deleteUpload(saved.preview.url), deleteUpload(saved.thumbnail.url)]);
      throw error;
    }
  }, 201, "references");
}
