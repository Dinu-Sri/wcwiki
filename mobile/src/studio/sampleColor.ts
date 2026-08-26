import { Skia } from "@shopify/react-native-skia";
import { manipulateAsync, SaveFormat } from "expo-image-manipulator";
import { clamp } from "@/src/studio/geometry";
import type { SampledColor } from "@/src/studio/types";

function toHex(r: number, g: number, b: number) {
  return `#${[r, g, b]
    .map((channel) => Math.round(channel).toString(16).padStart(2, "0"))
    .join("")
    .toUpperCase()}`;
}

export async function sampleColorAt(
  uri: string,
  x: number,
  y: number,
  imgW: number,
  imgH: number
): Promise<SampledColor | null> {
  const size = 6;
  const originX = clamp(Math.round(x - size / 2), 0, Math.max(0, imgW - size));
  const originY = clamp(Math.round(y - size / 2), 0, Math.max(0, imgH - size));
  const width = Math.min(size, imgW - originX);
  const height = Math.min(size, imgH - originY);
  if (width < 1 || height < 1) return null;

  const cropped = await manipulateAsync(
    uri,
    [{ crop: { originX, originY, width, height } }],
    { compress: 1, format: SaveFormat.PNG, base64: true }
  );
  if (!cropped.base64) return null;

  if (!Skia?.Data?.fromBase64 || !Skia.Image?.MakeImageFromEncoded) return null;
  const data = Skia.Data.fromBase64(cropped.base64);
  const image = Skia.Image.MakeImageFromEncoded(data);
  if (!image) return null;
  const pixels = image.readPixels();
  if (!pixels || pixels.length < 4) return null;

  let r = 0;
  let g = 0;
  let b = 0;
  let count = 0;
  for (let i = 0; i + 3 < pixels.length; i += 4) {
    r += pixels[i];
    g += pixels[i + 1];
    b += pixels[i + 2];
    count += 1;
  }
  if (count < 1) return null;
  r /= count;
  g /= count;
  b /= count;
  return { r: Math.round(r), g: Math.round(g), b: Math.round(b), hex: toHex(r, g, b) };
}
