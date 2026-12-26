import { NextRequest } from "next/server";
import { canBeCover, COVER_MIN_WIDTH, deleteProfileImage, deleteProfileImages, IMAGE_FIELDS, isFromArtist, parseImageDetails, replacedFiles } from "@/lib/profiles/images";
import { staffRemovePainting } from "@/lib/profiles/owner";
import { readImageFile, storeImageFile } from "@/lib/profiles/upload";
import { changeProfile, readBody, recordChange, Refusal, staffRoute, writerRoute } from "@/lib/profiles/staff";

type Context = { params: Promise<{ id: string; imageId: string }> };

// PATCH /api/admin/profiles/[id]/images/[imageId] — the details, or { cover } on its own
export async function PATCH(req: NextRequest, { params }: Context) {
  return writerRoute(req, async (user) => {
    const { id, imageId } = await params;
    const body = await readBody(req);
    return changeProfile(id, async (tx) => {
      const before = await tx.profileImage.findFirst({ where: { id: imageId, profileId: id, artistUserId: null } });
      if (!before) throw new Refusal(404, "Image not found");
      if (user.via && isFromArtist(before.right)) throw new Refusal(403, "Only a person can change an image that the artist gave or permitted");
      if ("cover" in body) {
        const { cover } = body;
        if (typeof cover !== "boolean" || Object.keys(body).length > 1) throw new Refusal(400, "Change the page header on its own");
        if (cover && !canBeCover(before)) {
          throw new Refusal(400, `The page header must be a free or artist-provided painting at least ${COVER_MIN_WIDTH} px wide`);
        }
        await tx.profileImage.updateMany({ where: { profileId: id, cover: true, artistUserId: null }, data: { cover: false } });
        const image = await tx.profileImage.update({ where: { id: imageId }, data: { cover } });
        await recordChange(tx, {
          profileId: id, userId: user.id, via: user.via, action: "update", target: `image:${imageId}`, before: { cover: before.cover }, after: { cover },
        });
        return image;
      }
      // The saved size depends on the right, so a new right needs a new file.
      if (body.right !== undefined && body.right !== before.right) {
        throw new Refusal(400, "To change the right, remove the image and add it again");
      }
      // Paintings and portraits have their own limits.
      if (before.right === "COMMENTARY" && body.role !== undefined && body.role !== before.role) {
        throw new Refusal(400, "To change a painting into a portrait, remove the image and add it again");
      }
      const current = Object.fromEntries(IMAGE_FIELDS.map((name) => [name, before[name]]));
      const parsed = parseImageDetails({ ...current, ...body });
      if (!parsed.ok) throw new Refusal(400, parsed.error);
      const cover = before.cover && canBeCover({ ...before, ...parsed.value });
      const image = await tx.profileImage.update({ where: { id: imageId }, data: { ...parsed.value, cover } });
      await recordChange(tx, { profileId: id, userId: user.id, via: user.via, action: "update", target: `image:${imageId}`, before, after: parsed.value });
      return image;
    });
  });
}

/** The longer side may only grow, and the shape must stay, so this cannot quietly become another picture. */
const isLargerCopy = (before: { width: number; height: number }, after: { width: number; height: number }) =>
  Math.max(after.width, after.height) > Math.max(before.width, before.height) &&
  Math.abs((after.width / after.height) / (before.width / before.height) - 1) < 0.02;

// PUT /api/admin/profiles/[id]/images/[imageId] — form data with "file": a larger copy of the same picture
export async function PUT(req: NextRequest, { params }: Context) {
  return writerRoute(req, async (user) => {
    const { id, imageId } = await params;
    const saved = await storeImageFile(readImageFile(await req.formData().catch(() => null)));
    const { image, unused } = await changeProfile(id, async (tx, profile) => {
      const before = await tx.profileImage.findFirst({ where: { id: imageId, profileId: id, artistUserId: null } });
      if (!before) throw new Refusal(404, "Image not found");
      if (user.via && isFromArtist(before.right)) throw new Refusal(403, "Only a person can change an image that the artist gave or permitted");
      if (!isLargerCopy(before, saved)) throw new Refusal(400, "Choose a larger copy of the same picture");
      const image = await tx.profileImage.update({ where: { id: imageId }, data: saved });
      await recordChange(tx, { profileId: id, userId: user.id, via: user.via, action: "replace file", target: `image:${imageId}`, before, after: saved });
      const isPublic = replacedFiles(profile.published, [image], [imageId]).includes(before.url);
      return { image, unused: isPublic ? [] : [before.url] };
    }).catch(async (error) => {
      await deleteProfileImage(saved.url);
      throw error;
    });
    await deleteProfileImages(unused);
    return image;
  });
}

// DELETE /api/admin/profiles/[id]/images/[imageId]
export async function DELETE(_req: NextRequest, { params }: Context) {
  return staffRoute(async (user) => {
    const { id, imageId } = await params;
    if (await staffRemovePainting(id, imageId, user.id)) return { id: imageId };
    const files = await changeProfile(id, async (tx, profile) => {
      const before = await tx.profileImage.findFirst({ where: { id: imageId, profileId: id, artistUserId: null } });
      if (!before) throw new Refusal(404, "Image not found");
      await tx.profileImage.delete({ where: { id: imageId } });
      await tx.artist.updateMany({ where: { image: before.url }, data: { image: null } });
      await recordChange(tx, { profileId: id, userId: user.id, action: "delete", target: `image:${imageId}`, before });
      return [before.url, ...replacedFiles(profile.published, [before], [imageId])];
    });
    await deleteProfileImages(files);
    return { id: imageId };
  });
}
