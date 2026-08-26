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

/**
 * Flatten the scene into a few large value/color regions.
 * Painters use this like a squint: k-means on luma + a little color,
 * so foliage, sky, and ground read as big masses instead of detail.
 */
export function applyMassMap(
  pixels: Uint8ClampedArray,
  width: number,
  height: number,
  k: number
) {
  const clusters = Math.max(2, Math.min(8, Math.round(k)));
  const step = Math.max(1, Math.floor(Math.sqrt((width * height) / 3500)));
  const samples: { y: number; r: number; g: number; b: number }[] = [];
  for (let y = 0; y < height; y += step) {
    for (let x = 0; x < width; x += step) {
      const i = (y * width + x) * 4;
      const r = pixels[i];
      const g = pixels[i + 1];
      const b = pixels[i + 2];
      samples.push({ y: 0.299 * r + 0.587 * g + 0.114 * b, r, g, b });
    }
  }
  if (samples.length < clusters) return;

  const ranked = [...samples].sort((a, b) => a.y - b.y);
  const centroids = Array.from({ length: clusters }, (_, index) => {
    const sample = ranked[Math.floor(((index + 0.5) / clusters) * (ranked.length - 1))];
    return { y: sample.y, r: sample.r, g: sample.g, b: sample.b };
  });

  const assign = new Int16Array(samples.length);
  for (let iter = 0; iter < 7; iter += 1) {
    for (let i = 0; i < samples.length; i += 1) {
      let best = 0;
      let bestD = Infinity;
      for (let c = 0; c < clusters; c += 1) {
        const dy = samples[i].y - centroids[c].y;
        const dr = samples[i].r - centroids[c].r;
        const dg = samples[i].g - centroids[c].g;
        const db = samples[i].b - centroids[c].b;
        const d = dy * dy * 5 + dr * dr + dg * dg + db * db;
        if (d < bestD) {
          bestD = d;
          best = c;
        }
      }
      assign[i] = best;
    }
    const sums = Array.from({ length: clusters }, () => ({ y: 0, r: 0, g: 0, b: 0, n: 0 }));
    for (let i = 0; i < samples.length; i += 1) {
      const bucket = sums[assign[i]];
      bucket.y += samples[i].y;
      bucket.r += samples[i].r;
      bucket.g += samples[i].g;
      bucket.b += samples[i].b;
      bucket.n += 1;
    }
    for (let c = 0; c < clusters; c += 1) {
      if (!sums[c].n) continue;
      centroids[c] = {
        y: sums[c].y / sums[c].n,
        r: sums[c].r / sums[c].n,
        g: sums[c].g / sums[c].n,
        b: sums[c].b / sums[c].n,
      };
    }
  }

  for (let p = 0; p < pixels.length; p += 4) {
    const r = pixels[p];
    const g = pixels[p + 1];
    const b = pixels[p + 2];
    const y = 0.299 * r + 0.587 * g + 0.114 * b;
    let best = 0;
    let bestD = Infinity;
    for (let c = 0; c < clusters; c += 1) {
      const dy = y - centroids[c].y;
      const dr = r - centroids[c].r;
      const dg = g - centroids[c].g;
      const db = b - centroids[c].b;
      const d = dy * dy * 5 + dr * dr + dg * dg + db * db;
      if (d < bestD) {
        bestD = d;
        best = c;
      }
    }
    pixels[p] = Math.round(centroids[best].r);
    pixels[p + 1] = Math.round(centroids[best].g);
    pixels[p + 2] = Math.round(centroids[best].b);
  }
}
