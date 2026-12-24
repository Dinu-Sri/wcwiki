import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";
import type { ImageRight } from "@prisma/client";
import sharp from "sharp";
import { COMMENTARY_MAX_SIDE } from "./image-rules";

export * from "./image-rules";

const MAX_SIDE = 1920;
const folder = () => path.join(process.env.UPLOAD_DIR || "./uploads", "profiles");

/** Save a smaller WebP copy. The original is not kept. */
export async function saveProfileImage(buffer: Buffer, right: ImageRight) {
  const side = right === "COMMENTARY" ? COMMENTARY_MAX_SIDE : MAX_SIDE;
  const { data, info } = await sharp(buffer)
    .rotate()
    .resize({ width: side, height: side, fit: "inside", withoutEnlargement: true })
    .webp({ quality: 80, effort: 6, smartSubsample: true })
    .toBuffer({ resolveWithObject: true });

  const name = `${randomUUID()}.webp`;
  await fs.mkdir(folder(), { recursive: true });
  await fs.writeFile(path.join(folder(), name), data);
  return { url: `/uploads/profiles/${name}`, width: info.width, height: info.height };
}

export async function deleteProfileImage(url: string) {
  await fs.rm(path.join(folder(), path.basename(url)), { force: true });
}
