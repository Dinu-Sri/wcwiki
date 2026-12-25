import { NextRequest } from "next/server";
import { deleteProfileImage, isFromArtist, MAX_COMMENTARY_IMAGES, parseImageDetails } from "@/lib/profiles/images";
import { changeProfile, recordChange, Refusal, writerRoute } from "@/lib/profiles/staff";
import { readImageFile, storeImageFile } from "@/lib/profiles/upload";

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
  return writerRoute(req, async (user) => {
    const { id } = await params;
    const form = await req.formData().catch(() => null);
    const file = readImageFile(form);
    const parsed = parseImageDetails(readDetails(form!.get("details")));
    if (!parsed.ok) throw new Refusal(400, parsed.error);
    const details = parsed.value;
    if (user.via && isFromArtist(details.right)) {
      throw new Refusal(403, "Only a person can record that somebody gave permission");
    }

    const saved = await storeImageFile(file, details.right);
    try {
      return await changeProfile(id, async (tx) => {
        if (details.right === "COMMENTARY") {
          const used = await tx.profileImage.count({ where: { profileId: id, right: "COMMENTARY", role: details.role } });
          if (details.role === "PORTRAIT" ? used > 0 : used >= MAX_COMMENTARY_IMAGES) {
            throw new Refusal(409, details.role === "PORTRAIT"
              ? "This profile already has a portrait shown with credit. Delete it first."
              : `This profile already has ${MAX_COMMENTARY_IMAGES} commentary images`);
          }
        }
        const image = await tx.profileImage.create({ data: { ...details, ...saved, profileId: id } });
        await recordChange(tx, { profileId: id, userId: user.id, via: user.via, action: "create", target: `image:${image.id}`, after: details });
        return image;
      });
    } catch (error) {
      await deleteProfileImage(saved.url);
      throw error;
    }
  }, 201);
}
