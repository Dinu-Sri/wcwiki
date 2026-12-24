import { randomUUID } from "crypto";
import fs from "fs/promises";
import path from "path";
import type { ImageRight } from "@prisma/client";
import sharp from "sharp";
import { COMMENTARY_MAX_SIDE, SMALL_WIDTH, smallImageUrl } from "./image-rules";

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
  const image = { url: `/uploads/profiles/${name}`, width: info.width, height: info.height };

  const small = smallImageUrl({ ...image, right });
  if (small) {
    await sharp(data).resize({ width: SMALL_WIDTH }).webp({ quality: 75, effort: 6 }).toFile(path.join(folder(), path.basename(small)));
  }
  return image;
}

export async function deleteProfileImage(url: string) {
  const name = path.basename(url);
  for (const file of [name, name.replace(/\.webp$/, `-${SMALL_WIDTH}.webp`)]) {
    await fs.rm(path.join(folder(), file), { force: true });
  }
}
