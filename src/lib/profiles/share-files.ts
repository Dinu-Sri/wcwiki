import fs from "fs/promises";
import os from "os";
import path from "path";
import sharp from "sharp";
import { profileImageFile } from "./images";

const MAX_FILES = 100;
const folder = () => process.env.SHARE_DIR || path.join(os.tmpdir(), "wcwiki-share");

/** Work under way, so that many visitors at once start it only one time. */
const building = new Map<string, Promise<Buffer>>();
/** The server is small, so files are made one after another. */
let queue: Promise<unknown> = Promise.resolve();

/** A card or PDF that is made once for each version of a page. */
export async function kept(slug: string, version: string, type: "jpg" | "pdf", build: () => Promise<Buffer>, limit = 30_000): Promise<Buffer> {
  const name = `${slug}.${version}.${type}`;
  const file = path.join(folder(), name);
  const ready = await fs.readFile(file).catch(() => null);
  if (ready) return ready;

  const running = building.get(name);
  if (running) return running;
  const work = queue.then(async () => {
    const data = await within(limit, build());
    await save(slug, name, data).catch((error) => console.error("[share] the file was not kept", error));
    return data;
  });
  queue = work.catch(() => undefined);
  building.set(name, work);
  try {
    return await work;
  } finally {
    building.delete(name);
  }
}

/** One file that never finishes, for example while it waits for a font, must not stop the others. */
async function within<T>(limit: number, work: Promise<T>): Promise<T> {
  let timer: NodeJS.Timeout | undefined;
  const tooLong = new Promise<never>((_, reject) => {
    timer = setTimeout(() => reject(new Error("The file took too long to make")), limit);
  });
  return Promise.race([work, tooLong]).finally(() => clearTimeout(timer));
}

async function save(slug: string, name: string, data: Buffer) {
  await fs.mkdir(folder(), { recursive: true });
  const file = path.join(folder(), name);
  // A reader must never find half a file.
  await fs.writeFile(`${file}.part`, data);
  await fs.rename(`${file}.part`, file);

  const others = (await fs.readdir(folder())).filter((other) => other !== name);
  const old = others.filter((other) => other.startsWith(`${slug}.`) && other.endsWith(path.extname(name)));
  const rest = await Promise.all(
    others.filter((other) => !old.includes(other)).map(async (other) => ({ other, at: (await fs.stat(path.join(folder(), other)).catch(() => null))?.mtimeMs ?? 0 }))
  );
  const tooMany = rest.sort((a, b) => b.at - a.at).slice(MAX_FILES - 1).map(({ other }) => other);
  await Promise.all([...old, ...tooMany].map((other) => fs.rm(path.join(folder(), other), { force: true })));
}

/** A JPEG copy cut to this shape, or null when the file is gone. */
export async function pictureFile(url: string, width: number, height: number, fit: "cover" | "inside" = "cover"): Promise<Buffer | null> {
  try {
    return await sharp(await fs.readFile(profileImageFile(url))).resize({ width, height, fit, withoutEnlargement: fit === "inside" }).flatten({ background: "#ffffff" }).jpeg({ quality: 82 }).toBuffer();
  } catch (error) {
    console.error("[share] an image could not be read", error);
    return null;
  }
}

export const fontFile = (name: "Geist-Regular" | "Geist-SemiBold" | "LibreCaslonDisplay-Regular") => path.join(process.cwd(), "assets", "fonts", `${name}.ttf`);
