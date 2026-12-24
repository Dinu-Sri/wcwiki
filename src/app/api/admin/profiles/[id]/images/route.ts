import { NextRequest } from "next/server";
import {
  deleteProfileImage, MAX_COMMENTARY_IMAGES, parseImageDetails, saveProfileImage,
} from "@/lib/profiles/images";
import { changeProfile, recordChange, Refusal, staffRoute } from "@/lib/profiles/staff";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

function readDetails(value: FormDataEntryValue | null) {
  try {
    const details: unknown = JSON.parse(String(value));
    if (typeof details === "object" && details !== null && !Array.isArray(details)) {
      return details as Record<string, unknown>;
    }
  } catch {}
  throw new Refusal(400, "Invalid request");
}

// POST /api/admin/profiles/[id]/images — form data with "file" and "details" (JSON)
export async function POST(req: NextRequest, { params }: { params: Promise<{ id: string }> }) {
  return staffRoute(async (user) => {
    const { id } = await params;
    const form = await req.formData().catch(() => null);
    const file = form?.get("file");
    if (!form || !(file instanceof File)) throw new Refusal(400, "Choose an image");
    if (!FILE_TYPES.includes(file.type)) throw new Refusal(400, "Use a JPEG, PNG, WebP, GIF or AVIF image");
    if (file.size > MAX_FILE_SIZE) throw new Refusal(400, "The image is larger than 10 MB");
    const parsed = parseImageDetails(readDetails(form.get("details")));
    if (!parsed.ok) throw new Refusal(400, parsed.error);
    const details = parsed.value;

    const saved = await saveProfileImage(Buffer.from(await file.arrayBuffer()), details.right).catch(() => {
      throw new Refusal(400, "This file could not be read as an image");
    });
    try {
      return await changeProfile(id, async (tx) => {
        if (details.right === "COMMENTARY") {
          const used = await tx.profileImage.count({ where: { profileId: id, right: "COMMENTARY" } });
          if (used >= MAX_COMMENTARY_IMAGES) {
            throw new Refusal(409, `This profile already has ${MAX_COMMENTARY_IMAGES} commentary images`);
          }
        }
        const image = await tx.profileImage.create({ data: { ...details, ...saved, profileId: id } });
        await recordChange(tx, { profileId: id, userId: user.id, action: "create", target: `image:${image.id}`, after: details });
        return image;
      });
    } catch (error) {
      await deleteProfileImage(saved.url);
      throw error;
    }
  }, 201);
}
