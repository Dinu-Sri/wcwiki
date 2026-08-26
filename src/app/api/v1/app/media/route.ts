import { NextRequest } from "next/server";
import { db } from "@/lib/db";
import { appError, appOkPrivate, publicAssetUrl } from "@/lib/app-api";
import { requireAppUser } from "@/lib/app-auth";
import { rateLimit } from "@/lib/community";
import { uploadCommunityImage } from "@/lib/storage";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const ALLOWED_TYPES = ["image/jpeg", "image/png", "image/webp", "image/heic", "image/heif"];

export async function POST(req: NextRequest) {
  const auth = await requireAppUser(req);
  if (auth instanceof Response) return auth;

  if (!rateLimit(`media:${auth.id}`, 10, 60 * 60 * 1000)) {
    return appError("RATE_LIMITED", "Too many uploads. Try again later.", 429);
  }

  try {
    const formData = await req.formData();
    const file = formData.get("file");
    if (!(file instanceof File)) {
      return appError("NO_FILE", "Choose a painting photo to upload.", 400);
    }
    if (file.size > MAX_FILE_SIZE) {
      return appError("FILE_TOO_LARGE", "Photos must be 10MB or smaller.", 400);
    }
    if (file.type && !ALLOWED_TYPES.includes(file.type) && !file.type.startsWith("image/")) {
      return appError("FILE_TYPE", "Use a JPEG, PNG, or WebP photo.", 400);
    }

    const buffer = Buffer.from(await file.arrayBuffer());
    const uploaded = await uploadCommunityImage(buffer, file.name || "painting.jpg");

    await db.media.create({
      data: {
        url: uploaded.preview.url,
        filename: file.name || "painting.jpg",
        width: uploaded.preview.width,
        height: uploaded.preview.height,
        size: uploaded.preview.size,
        format: "webp",
        subfolder: "community",
        uploadedById: auth.id,
      },
    });

    return appOkPrivate({
      imageUrl: publicAssetUrl(uploaded.preview.url),
      thumbnailUrl: publicAssetUrl(uploaded.thumbnail.url),
      width: uploaded.preview.width,
      height: uploaded.preview.height,
      path: uploaded.preview.url,
      thumbnailPath: uploaded.thumbnail.url,
    });
  } catch (error) {
    console.error("[app/media]", error);
    return appError("UPLOAD_FAILED", "Could not upload the painting.", 500);
  }
}
