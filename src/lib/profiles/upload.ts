import type { ImageRight } from "@prisma/client";
import { saveProfileImage } from "./images";
import { Refusal } from "./staff";

const MAX_FILE_SIZE = 10 * 1024 * 1024;
const FILE_TYPES = ["image/jpeg", "image/png", "image/webp", "image/gif", "image/avif"];

export function readImageFile(form: FormData | null): File {
  const file = form?.get("file");
  if (!(file instanceof File)) throw new Refusal(400, "Choose an image");
  if (!FILE_TYPES.includes(file.type)) throw new Refusal(400, "Use a JPEG, PNG, WebP, GIF or AVIF image");
  if (file.size > MAX_FILE_SIZE) throw new Refusal(400, "The image is larger than 10 MB");
  return file;
}

export const storeImageFile = async (file: File, right: ImageRight) =>
  saveProfileImage(Buffer.from(await file.arrayBuffer()), right).catch(() => {
    throw new Refusal(400, "This file could not be read as an image");
  });
