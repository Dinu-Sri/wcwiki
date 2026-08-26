/** Matches the mobile Skia SKSL value/notan quantizer. */

export type StudioMode = "original" | "values" | "notan";

export function quantizeLuma(r: number, g: number, b: number, levels: number, threshold: number) {
  const luma = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  const shifted = Math.min(1, Math.max(0, luma + (threshold - 0.5) * 0.55));
  const denom = Math.max(levels - 1, 1);
  const q = Math.floor(shifted * levels + 0.0001) / denom;
  return Math.round(q * 255);
}

export function applyValueStudy(
  pixels: Uint8ClampedArray,
  mode: StudioMode,
  levels: number,
  threshold: number
) {
  if (mode === "original") return;
  const steps = mode === "notan" ? 2 : levels;
  for (let i = 0; i < pixels.length; i += 4) {
    const q = quantizeLuma(pixels[i], pixels[i + 1], pixels[i + 2], steps, threshold);
    pixels[i] = q;
    pixels[i + 1] = q;
    pixels[i + 2] = q;
  }
}

export function toHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}
