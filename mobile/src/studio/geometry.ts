export type Rect = { x: number; y: number; w: number; h: number };

export const MIN_CROP = 72;
export const HANDLE_HIT = 28;
export const MIN_SCALE = 0.4;
export const MAX_SCALE = 8;

export type DragKind = "nw" | "ne" | "sw" | "se" | "move" | "image";

export function clamp(n: number, min: number, max: number) {
  "worklet";
  return Math.max(min, Math.min(max, n));
}

export function containRect(stageW: number, stageH: number, imgW: number, imgH: number): Rect {
  "worklet";
  if (imgW < 1 || imgH < 1 || stageW < 1 || stageH < 1) {
    return { x: 0, y: 0, w: stageW, h: stageH };
  }
  const fit = Math.min(stageW / imgW, stageH / imgH);
  const w = imgW * fit;
  const h = imgH * fit;
  return { x: (stageW - w) / 2, y: (stageH - h) / 2, w, h };
}

export function clampBox(box: Rect, stageW: number, stageH: number): Rect {
  "worklet";
  let { x, y, w, h } = box;
  w = clamp(w, MIN_CROP, stageW);
  h = clamp(h, MIN_CROP, stageH);
  x = clamp(x, 0, Math.max(0, stageW - w));
  y = clamp(y, 0, Math.max(0, stageH - h));
  return { x, y, w, h };
}

export function applyAspect(box: Rect, aspect: number, stageW: number, stageH: number): Rect {
  "worklet";
  const cx = box.x + box.w / 2;
  const cy = box.y + box.h / 2;
  let w = box.w;
  let h = w / aspect;
  if (h > stageH) {
    h = stageH;
    w = h * aspect;
  }
  if (w > stageW) {
    w = stageW;
    h = w / aspect;
  }
  if (h < MIN_CROP) {
    h = MIN_CROP;
    w = h * aspect;
  }
  if (w < MIN_CROP) {
    w = MIN_CROP;
    h = w / aspect;
  }
  return clampBox({ x: cx - w / 2, y: cy - h / 2, w, h }, stageW, stageH);
}

export function defaultCropBox(stageW: number, stageH: number, aspect: number): Rect {
  "worklet";
  const inset = Math.max(16, Math.min(stageW, stageH) * 0.08);
  const available: Rect = {
    x: inset,
    y: inset,
    w: Math.max(MIN_CROP, stageW - inset * 2),
    h: Math.max(MIN_CROP, stageH - inset * 2),
  };
  if (aspect <= 0) return clampBox(available, stageW, stageH);
  return applyAspect(available, aspect, stageW, stageH);
}

export function hitTestCrop(x: number, y: number, box: Rect, handle: number): DragKind {
  "worklet";
  if (Math.abs(x - box.x) <= handle && Math.abs(y - box.y) <= handle) return "nw";
  if (Math.abs(x - (box.x + box.w)) <= handle && Math.abs(y - box.y) <= handle) return "ne";
  if (Math.abs(x - box.x) <= handle && Math.abs(y - (box.y + box.h)) <= handle) return "sw";
  if (Math.abs(x - (box.x + box.w)) <= handle && Math.abs(y - (box.y + box.h)) <= handle) {
    return "se";
  }
  const inside =
    x >= box.x && x <= box.x + box.w && y >= box.y && y <= box.y + box.h;
  if (!inside) return "image";
  const onEdge =
    x - box.x <= handle ||
    box.x + box.w - x <= handle ||
    y - box.y <= handle ||
    box.y + box.h - y <= handle;
  if (onEdge) return "move";
  return "image";
}

export function moveCrop(box: Rect, dx: number, dy: number, stageW: number, stageH: number): Rect {
  "worklet";
  return clampBox({ ...box, x: box.x + dx, y: box.y + dy }, stageW, stageH);
}

export function resizeCrop(
  box: Rect,
  corner: Exclude<DragKind, "move" | "image">,
  dx: number,
  dy: number,
  stageW: number,
  stageH: number,
  aspect: number
): Rect {
  "worklet";
  if (aspect <= 0) {
    let { x, y, w, h } = box;
    if (corner === "nw" || corner === "ne") {
      const nextY = Math.min(y + dy, y + h - MIN_CROP);
      h = y + h - nextY;
      y = nextY;
    }
    if (corner === "sw" || corner === "se") {
      h = h + dy;
    }
    if (corner === "nw" || corner === "sw") {
      const nextX = Math.min(x + dx, x + w - MIN_CROP);
      w = x + w - nextX;
      x = nextX;
    }
    if (corner === "ne" || corner === "se") {
      w = w + dx;
    }
    return clampBox({ x, y, w, h }, stageW, stageH);
  }

  const right = box.x + box.w;
  const bottom = box.y + box.h;
  const dominant = Math.abs(dx) > Math.abs(dy) * aspect ? "x" : "y";

  let w = box.w;
  let h = box.h;

  if (dominant === "x") {
    if (corner === "ne" || corner === "se") w = box.w + dx;
    else w = box.w - dx;
    h = w / aspect;
  } else {
    if (corner === "sw" || corner === "se") h = box.h + dy;
    else h = box.h - dy;
    w = h * aspect;
  }

  w = Math.max(MIN_CROP, w);
  h = Math.max(MIN_CROP, w / aspect);
  w = h * aspect;

  let x = box.x;
  let y = box.y;
  if (corner === "nw") {
    x = right - w;
    y = bottom - h;
  } else if (corner === "ne") {
    x = box.x;
    y = bottom - h;
  } else if (corner === "sw") {
    x = right - w;
    y = box.y;
  } else {
    x = box.x;
    y = box.y;
  }

  if (x < 0) {
    w += x;
    h = w / aspect;
    x = 0;
    if (corner === "nw" || corner === "ne") y = bottom - h;
  }
  if (y < 0) {
    h += y;
    w = h * aspect;
    y = 0;
    if (corner === "nw" || corner === "sw") x = right - w;
  }
  if (x + w > stageW) {
    w = stageW - x;
    h = w / aspect;
    if (corner === "nw" || corner === "ne") y = bottom - h;
  }
  if (y + h > stageH) {
    h = stageH - y;
    w = h * aspect;
    if (corner === "nw" || corner === "sw") x = right - w;
  }

  return clampBox({ x, y, w, h }, stageW, stageH);
}

export function invertViewPoint(
  sx: number,
  sy: number,
  stageW: number,
  stageH: number,
  scale: number,
  tx: number,
  ty: number
) {
  const cx = stageW / 2;
  const cy = stageH / 2;
  const safeScale = scale === 0 ? 1 : scale;
  return {
    x: (sx - cx - tx) / safeScale + cx,
    y: (sy - cy - ty) / safeScale + cy,
  };
}

export function stagePointToImagePixel(opts: {
  sx: number;
  sy: number;
  stageW: number;
  stageH: number;
  imgW: number;
  imgH: number;
  scale: number;
  tx: number;
  ty: number;
  flipped: boolean;
}): { x: number; y: number } | null {
  const { sx, sy, stageW, stageH, imgW, imgH, scale, tx, ty, flipped } = opts;
  if (imgW < 1 || imgH < 1 || stageW < 1 || stageH < 1) return null;
  const local = invertViewPoint(sx, sy, stageW, stageH, scale, tx, ty);
  const fitted = containRect(stageW, stageH, imgW, imgH);
  const fit = fitted.w / imgW;
  let px = (local.x - fitted.x) / fit;
  let py = (local.y - fitted.y) / fit;
  if (flipped) px = imgW - px;
  if (px < 0 || py < 0 || px >= imgW || py >= imgH) return null;
  return { x: px, y: py };
}

export function cropToImagePixels(opts: {
  crop: Rect;
  stageW: number;
  stageH: number;
  imgW: number;
  imgH: number;
  scale: number;
  tx: number;
  ty: number;
  flipped: boolean;
}): { originX: number; originY: number; width: number; height: number } | null {
  const { crop, stageW, stageH, imgW, imgH, scale, tx, ty, flipped } = opts;
  if (imgW < 8 || imgH < 8 || stageW < 8 || stageH < 8) return null;

  const corners = [
    invertViewPoint(crop.x, crop.y, stageW, stageH, scale, tx, ty),
    invertViewPoint(crop.x + crop.w, crop.y, stageW, stageH, scale, tx, ty),
    invertViewPoint(crop.x, crop.y + crop.h, stageW, stageH, scale, tx, ty),
    invertViewPoint(crop.x + crop.w, crop.y + crop.h, stageW, stageH, scale, tx, ty),
  ];

  const fitted = containRect(stageW, stageH, imgW, imgH);
  const fit = fitted.w / imgW;

  const mapped = corners.map((point) => {
    let px = (point.x - fitted.x) / fit;
    let py = (point.y - fitted.y) / fit;
    if (flipped) px = imgW - px;
    return { x: px, y: py };
  });

  let minX = Math.min(...mapped.map((p) => p.x));
  let maxX = Math.max(...mapped.map((p) => p.x));
  let minY = Math.min(...mapped.map((p) => p.y));
  let maxY = Math.max(...mapped.map((p) => p.y));

  minX = clamp(minX, 0, imgW);
  maxX = clamp(maxX, 0, imgW);
  minY = clamp(minY, 0, imgH);
  maxY = clamp(maxY, 0, imgH);

  const originX = Math.round(minX);
  const originY = Math.round(minY);
  const width = Math.round(maxX - minX);
  const height = Math.round(maxY - minY);

  if (originX + width > imgW || originY + height > imgH) {
    return {
      originX,
      originY,
      width: Math.max(1, Math.min(width, imgW - originX)),
      height: Math.max(1, Math.min(height, imgH - originY)),
    };
  }

  if (width < 32 || height < 32) return null;
  return { originX, originY, width, height };
}
