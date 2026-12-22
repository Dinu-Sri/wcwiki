import path from "path";

const IMAGE_TYPES: Record<string, string> = {
  ".webp": "image/webp",
  ".jpg": "image/jpeg",
  ".jpeg": "image/jpeg",
  ".png": "image/png",
  ".gif": "image/gif",
  ".avif": "image/avif",
};

/** Resolve a public image inside the uploads folder, or null when it must not be served. */
export function resolvePublicUpload(uploadDir: string, parts: string[]) {
  const root = path.resolve(uploadDir);
  const filePath = path.resolve(root, ...parts);
  const relative = path.relative(root, filePath);
  if (!relative || relative.startsWith("..") || path.isAbsolute(relative)) return null;

  const segments = relative.split(path.sep);
  if (segments[0].toLowerCase() === "logs" || segments.some((part) => part.startsWith("."))) {
    return null;
  }

  const contentType = IMAGE_TYPES[path.extname(filePath).toLowerCase()];
  return contentType ? { filePath, contentType } : null;
}
