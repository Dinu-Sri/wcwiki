"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { applyMassMap, applyValueStudy, toHex, type StudioMode } from "@/lib/studio";

type Props = {
  title: string;
  imageUrl: string;
  backHref: string;
  backLabel: string;
  referenceSlug?: string | null;
};

type Box = { x: number; y: number; w: number; h: number };
type Sample = { hex: string; r: number; g: number; b: number };
type Handle = "nw" | "ne" | "sw" | "se";
type Drag =
  | { kind: "pan"; x: number; y: number; tx: number; ty: number }
  | { kind: "move-box"; x: number; y: number; box: Box }
  | { kind: "resize"; handle: Handle; x: number; y: number; box: Box };

const ASPECTS = [
  { label: "Free", value: 0 },
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:2", value: 3 / 2 },
  { label: "16:9", value: 16 / 9 },
];

const MIN_ZOOM = 0.4;
const MAX_ZOOM = 8;

export function StudioWorkspace({ title, imageUrl, backHref, backLabel, referenceSlug }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceRef = useRef<HTMLCanvasElement | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<Drag | null>(null);
  const viewRef = useRef({ scale: 1, tx: 0, ty: 0 });

  const [mode, setMode] = useState<StudioMode>("values");
  const [levels, setLevels] = useState<2 | 3 | 5 | 7>(3);
  const [threshold, setThreshold] = useState(0.58);
  const [flipped, setFlipped] = useState(false);
  const [grid, setGrid] = useState(0);
  const [squint, setSquint] = useState(0);
  const [masses, setMasses] = useState(0);
  const [tool, setTool] = useState<"none" | "crop" | "color">("none");
  const [cropAspect, setCropAspect] = useState(0);
  const [cropBox, setCropBox] = useState<Box | null>(null);
  const [view, setView] = useState({ scale: 1, tx: 0, ty: 0 });
  const [sampled, setSampled] = useState<Sample | null>(null);
  const [palette, setPalette] = useState<Sample[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);
  const [stageSize, setStageSize] = useState({ w: 0, h: 0 });

  viewRef.current = view;
  const cropMode = tool === "crop";
  const colorMode = tool === "color";

  const imageDest = useCallback(
    (source: HTMLCanvasElement, stageW: number, stageH: number, next = view) => {
      const w = source.width * next.scale;
      const h = source.height * next.scale;
      return { x: next.tx, y: next.ty, w, h };
    },
    [view]
  );

  const fitView = useCallback((source: HTMLCanvasElement, stageW: number, stageH: number, padding = 24) => {
    const scale = Math.min((stageW - padding * 2) / source.width, (stageH - padding * 2) / source.height);
    const w = source.width * scale;
    const h = source.height * scale;
    return { scale, tx: (stageW - w) / 2, ty: (stageH - h) / 2 };
  }, []);

  const defaultCrop = useCallback((stageW: number, stageH: number, aspect: number) => {
    const pad = 36;
    const maxW = Math.max(80, stageW - pad * 2);
    const maxH = Math.max(80, stageH - pad * 2);
    let w = maxW * 0.86;
    let h = maxH * 0.86;
    if (aspect > 0) {
      if (w / h > aspect) w = h * aspect;
      else h = w / aspect;
    }
    return { x: (stageW - w) / 2, y: (stageH - h) / 2, w, h };
  }, []);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const source = sourceRef.current;
    const stage = stageRef.current;
    if (!canvas || !source || !stage) return;
    const stageW = stage.clientWidth;
    const stageH = stage.clientHeight;
    if (stageW < 8 || stageH < 8) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(stageW * dpr);
    canvas.height = Math.round(stageH * dpr);
    canvas.style.width = `${stageW}px`;
    canvas.style.height = `${stageH}px`;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = "#1c1f22";
    ctx.fillRect(0, 0, stageW, stageH);

    const dest = imageDest(source, stageW, stageH);
    ctx.save();
    if (squint > 0) ctx.filter = `blur(${squint}px)`;
    if (flipped) {
      ctx.translate(dest.x + dest.w, dest.y);
      ctx.scale(-1, 1);
      ctx.drawImage(source, 0, 0, dest.w, dest.h);
    } else {
      ctx.drawImage(source, dest.x, dest.y, dest.w, dest.h);
    }
    ctx.filter = "none";
    ctx.restore();

    if (mode !== "original" || masses > 1) {
      const x = Math.max(0, Math.floor(dest.x * dpr));
      const y = Math.max(0, Math.floor(dest.y * dpr));
      const w = Math.min(canvas.width - x, Math.ceil(Math.abs(dest.w) * dpr));
      const h = Math.min(canvas.height - y, Math.ceil(Math.abs(dest.h) * dpr));
      if (w > 4 && h > 4) {
        const frame = ctx.getImageData(x, y, w, h);
        if (mode !== "original") applyValueStudy(frame.data, mode, levels, threshold);
        if (masses > 1) applyMassMap(frame.data, w, h, masses);
        ctx.putImageData(frame, x, y);
      }
    }
  }, [flipped, imageDest, levels, masses, mode, squint, threshold]);

  useEffect(() => {
    const image = new Image();
    image.crossOrigin = "anonymous";
    image.onload = () => {
      const max = 1800;
      const scale = Math.min(1, max / Math.max(image.width, image.height));
      const w = Math.max(1, Math.round(image.width * scale));
      const h = Math.max(1, Math.round(image.height * scale));
      const source = document.createElement("canvas");
      source.width = w;
      source.height = h;
      const ctx = source.getContext("2d");
      if (!ctx) {
        setError("Could not prepare the study canvas.");
        return;
      }
      ctx.drawImage(image, 0, 0, w, h);
      sourceRef.current = source;
      const stage = stageRef.current;
      if (stage) {
        const next = fitView(source, stage.clientWidth, stage.clientHeight);
        setView(next);
        viewRef.current = next;
        setStageSize({ w: stage.clientWidth, h: stage.clientHeight });
      }
      setReady(true);
      setError(null);
    };
    image.onerror = () => setError("Could not load this image for Studio.");
    image.src = imageUrl;
  }, [fitView, imageUrl]);

  useEffect(() => {
    if (!ready) return;
    draw();
  }, [draw, ready, view]);

  useEffect(() => {
    if (!ready) return;
    const stage = stageRef.current;
    if (!stage) return;
    const observer = new ResizeObserver(() => {
      setStageSize({ w: stage.clientWidth, h: stage.clientHeight });
      draw();
    });
    observer.observe(stage);
    const onWheelNative = (event: WheelEvent) => {
      event.preventDefault();
      const rect = stage.getBoundingClientRect();
      const factor = event.deltaY > 0 ? 0.92 : 1.08;
      const current = viewRef.current;
      const originX = event.clientX - rect.left;
      const originY = event.clientY - rect.top;
      const nextScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, current.scale * factor));
      const ratio = nextScale / current.scale;
      setView({
        scale: nextScale,
        tx: originX - (originX - current.tx) * ratio,
        ty: originY - (originY - current.ty) * ratio,
      });
    };
    stage.addEventListener("wheel", onWheelNative, { passive: false });
    return () => {
      observer.disconnect();
      stage.removeEventListener("wheel", onWheelNative);
    };
  }, [draw, ready]);

  useEffect(() => {
    if (!cropMode || !stageSize.w) return;
    setCropBox((current) => current ?? defaultCrop(stageSize.w, stageSize.h, cropAspect));
  }, [cropAspect, cropMode, defaultCrop, stageSize.h, stageSize.w]);

  function setAspect(aspect: number) {
    setCropAspect(aspect);
    if (!stageSize.w) return;
    setCropBox(defaultCrop(stageSize.w, stageSize.h, aspect));
  }

  function zoomAt(factor: number, cx?: number, cy?: number) {
    const source = sourceRef.current;
    const stage = stageRef.current;
    if (!source || !stage) return;
    const originX = cx ?? stage.clientWidth / 2;
    const originY = cy ?? stage.clientHeight / 2;
    const nextScale = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, view.scale * factor));
    const ratio = nextScale / view.scale;
    setView({
      scale: nextScale,
      tx: originX - (originX - view.tx) * ratio,
      ty: originY - (originY - view.ty) * ratio,
    });
  }

  function resetView() {
    const source = sourceRef.current;
    const stage = stageRef.current;
    if (!source || !stage) return;
    setView(fitView(source, stage.clientWidth, stage.clientHeight, cropMode ? 48 : 24));
  }

  function stageToSource(clientX: number, clientY: number) {
    const source = sourceRef.current;
    const stage = stageRef.current;
    if (!source || !stage) return null;
    const rect = stage.getBoundingClientRect();
    let x = clientX - rect.left;
    const y = clientY - rect.top;
    const dest = imageDest(source, stage.clientWidth, stage.clientHeight);
    if (flipped) x = dest.x + dest.w - (x - dest.x);
    const sx = ((x - dest.x) / dest.w) * source.width;
    const sy = ((y - dest.y) / dest.h) * source.height;
    return { sx, sy, x, y };
  }

  function sampleAt(clientX: number, clientY: number) {
    const source = sourceRef.current;
    const mapped = stageToSource(clientX, clientY);
    if (!source || !mapped) return;
    const ctx = source.getContext("2d");
    if (!ctx) return;
    const size = 6;
    const ox = Math.max(0, Math.min(source.width - size, Math.round(mapped.sx - 3)));
    const oy = Math.max(0, Math.min(source.height - size, Math.round(mapped.sy - 3)));
    const data = ctx.getImageData(ox, oy, size, size).data;
    let r = 0;
    let g = 0;
    let b = 0;
    let n = 0;
    for (let i = 0; i < data.length; i += 4) {
      r += data[i];
      g += data[i + 1];
      b += data[i + 2];
      n += 1;
    }
    if (!n) return;
    const sample = { r: Math.round(r / n), g: Math.round(g / n), b: Math.round(b / n), hex: "" };
    sample.hex = toHex(sample.r, sample.g, sample.b);
    setSampled(sample);
    setPalette((current) => {
      if (current.some((item) => item.hex === sample.hex)) return current;
      return [sample, ...current].slice(0, 8);
    });
  }

  function hitHandle(x: number, y: number, box: Box): Handle | null {
    const pad = 18;
    const corners: [Handle, number, number][] = [
      ["nw", box.x, box.y],
      ["ne", box.x + box.w, box.y],
      ["sw", box.x, box.y + box.h],
      ["se", box.x + box.w, box.y + box.h],
    ];
    for (const [handle, hx, hy] of corners) {
      if (Math.abs(x - hx) <= pad && Math.abs(y - hy) <= pad) return handle;
    }
    return null;
  }

  function onPointerDown(event: React.PointerEvent<HTMLDivElement>) {
    const stage = stageRef.current;
    if (!stage) return;
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (colorMode) {
      sampleAt(event.clientX, event.clientY);
      return;
    }

    if (cropMode && cropBox) {
      const handle = hitHandle(x, y, cropBox);
      if (handle) {
        dragRef.current = { kind: "resize", handle, x, y, box: cropBox };
        stage.setPointerCapture(event.pointerId);
        return;
      }
      const inside =
        x >= cropBox.x && x <= cropBox.x + cropBox.w && y >= cropBox.y && y <= cropBox.y + cropBox.h;
      if (inside && cropAspect === 0 && event.shiftKey) {
        dragRef.current = { kind: "move-box", x, y, box: cropBox };
        stage.setPointerCapture(event.pointerId);
        return;
      }
    }

    dragRef.current = { kind: "pan", x, y, tx: view.tx, ty: view.ty };
    stage.setPointerCapture(event.pointerId);
  }

  function onPointerMove(event: React.PointerEvent<HTMLDivElement>) {
    const drag = dragRef.current;
    const stage = stageRef.current;
    if (!drag || !stage) return;
    const rect = stage.getBoundingClientRect();
    const x = event.clientX - rect.left;
    const y = event.clientY - rect.top;

    if (drag.kind === "pan") {
      setView((current) => ({
        ...current,
        tx: drag.tx + (x - drag.x),
        ty: drag.ty + (y - drag.y),
      }));
      return;
    }

    if (drag.kind === "move-box") {
      setCropBox({
        ...drag.box,
        x: drag.box.x + (x - drag.x),
        y: drag.box.y + (y - drag.y),
      });
      return;
    }

    const start = drag.box;
    const next = { ...start };
    if (drag.handle.includes("w")) {
      next.x = start.x + (x - drag.x);
      next.w = start.w - (x - drag.x);
    }
    if (drag.handle.includes("e")) next.w = start.w + (x - drag.x);
    if (drag.handle.includes("n")) {
      next.y = start.y + (y - drag.y);
      next.h = start.h - (y - drag.y);
    }
    if (drag.handle.includes("s")) next.h = start.h + (y - drag.y);
    if (next.w < 48) next.w = 48;
    if (next.h < 48) next.h = 48;
    if (cropAspect > 0) {
      if (drag.handle === "ne" || drag.handle === "nw") next.h = next.w / cropAspect;
      else next.h = next.w / cropAspect;
    }
    setCropBox(next);
  }

  function onPointerUp() {
    dragRef.current = null;
  }

  function applyCrop() {
    const source = sourceRef.current;
    const stage = stageRef.current;
    if (!source || !stage || !cropBox) return;
    const dest = imageDest(source, stage.clientWidth, stage.clientHeight);
    if (dest.w < 1 || dest.h < 1) return;
    let sx = ((cropBox.x - dest.x) / dest.w) * source.width;
    let sy = ((cropBox.y - dest.y) / dest.h) * source.height;
    let sw = (cropBox.w / dest.w) * source.width;
    let sh = (cropBox.h / dest.h) * source.height;
    if (flipped) sx = source.width - sx - sw;
    sx = Math.max(0, Math.min(source.width - 2, sx));
    sy = Math.max(0, Math.min(source.height - 2, sy));
    sw = Math.max(2, Math.min(source.width - sx, sw));
    sh = Math.max(2, Math.min(source.height - sy, sh));

    const baked = document.createElement("canvas");
    baked.width = Math.max(2, Math.round(sw));
    baked.height = Math.max(2, Math.round(sh));
    const ctx = baked.getContext("2d");
    if (!ctx) return;
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, baked.width, baked.height);
    sourceRef.current = baked;
    setFlipped(false);
    const next = fitView(baked, stage.clientWidth, stage.clientHeight);
    setView(next);
    setCropBox(null);
    setTool("none");
  }

  function downloadStudy() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    const exportCanvas = document.createElement("canvas");
    if (cropMode && cropBox) {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      exportCanvas.width = Math.round(cropBox.w * dpr);
      exportCanvas.height = Math.round(cropBox.h * dpr);
      const ctx = exportCanvas.getContext("2d");
      if (!ctx) {
        setBusy(false);
        return;
      }
      ctx.drawImage(
        canvas,
        cropBox.x * dpr,
        cropBox.y * dpr,
        cropBox.w * dpr,
        cropBox.h * dpr,
        0,
        0,
        exportCanvas.width,
        exportCanvas.height
      );
    } else {
      exportCanvas.width = canvas.width;
      exportCanvas.height = canvas.height;
      const ctx = exportCanvas.getContext("2d");
      ctx?.drawImage(canvas, 0, 0);
    }
    exportCanvas.toBlob((blob) => {
      setBusy(false);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title.replace(/[^\w]+/g, "-").toLowerCase()}-study.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  const showLevels = mode !== "original";

  return (
    <div className="flex min-h-screen flex-col bg-[#2A2E32] text-[#F8F7F2]">
      <header className="flex items-center gap-3 px-4 py-3">
        <Link href={backHref} className="text-sm text-[#D9D6CF] hover:text-white">
          ← {backLabel}
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-center text-sm font-medium">
          {cropMode ? "Crop & zoom" : colorMode ? "Sample color" : title}
        </h1>
        {cropMode ? (
          <button type="button" onClick={applyCrop} className="text-sm font-semibold text-[#7FB3B0]">
            Apply
          </button>
        ) : colorMode ? (
          <button type="button" onClick={() => setTool("none")} className="text-sm text-[#7FB3B0]">
            Done
          </button>
        ) : (
          <span className="w-10" />
        )}
      </header>

      <div
        ref={stageRef}
        className="relative min-h-[46vh] flex-1 touch-none overflow-hidden"
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={onPointerUp}
        onPointerCancel={onPointerUp}
        style={{ cursor: colorMode ? "crosshair" : cropMode ? "default" : "grab" }}
      >
        {error ? <p className="relative z-10 p-6 text-sm text-red-300">{error}</p> : null}
        <canvas ref={canvasRef} className="absolute inset-0 h-full w-full" />
        {grid > 1 && !cropMode ? <GridOverlay cols={grid} /> : null}
        {cropMode && cropBox ? <CropFrame box={cropBox} /> : null}
        <div className="absolute bottom-3 right-3 z-20 flex items-center gap-1 rounded-full bg-black/50 p-1 text-xs">
          <button type="button" className="rounded-full px-2 py-1 hover:bg-white/10" onClick={() => zoomAt(0.85)}>
            −
          </button>
          <span className="min-w-12 text-center tabular-nums">{Math.round(view.scale * 100)}%</span>
          <button type="button" className="rounded-full px-2 py-1 hover:bg-white/10" onClick={() => zoomAt(1.18)}>
            +
          </button>
          <button type="button" className="rounded-full px-2 py-1 hover:bg-white/10" onClick={resetView}>
            Fit
          </button>
        </div>
      </div>

      <section className="border-t border-white/10 px-4 py-4">
        {colorMode ? (
          <div className="mx-auto max-w-xl space-y-3">
            <p className="text-sm text-[#C5C1B8]">Click the picture to sample a local color from the original.</p>
            {sampled ? (
              <div className="flex items-center gap-3">
                <span className="h-10 w-10 rounded-lg border border-white/20" style={{ background: sampled.hex }} />
                <div>
                  <p className="font-mono text-sm">{sampled.hex}</p>
                  <p className="text-xs text-[#C5C1B8]">
                    R {sampled.r} · G {sampled.g} · B {sampled.b}
                  </p>
                </div>
              </div>
            ) : (
              <p className="text-xs text-[#C5C1B8]">No sample yet</p>
            )}
            {palette.length > 0 ? (
              <div className="flex gap-2">
                {palette.map((color) => (
                  <button
                    key={color.hex}
                    type="button"
                    onClick={() => setSampled(color)}
                    className="h-7 w-7 rounded-full border border-white/20"
                    style={{ background: color.hex }}
                    aria-label={color.hex}
                  />
                ))}
              </div>
            ) : null}
          </div>
        ) : cropMode ? (
          <div className="mx-auto max-w-xl space-y-3">
            <p className="text-sm text-[#C5C1B8]">
              Drag the image inside the frame. Scroll or use + / − to zoom. Freehand: drag the corners. Shift-drag moves the free frame.
            </p>
            <div className="flex flex-wrap gap-2">
              {ASPECTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => setAspect(item.value)}
                  className={`rounded-full px-3 py-1.5 text-xs ${
                    cropAspect === item.value ? "bg-white text-[#2A2E32]" : "bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex gap-2">
              <button type="button" onClick={() => setTool("none")} className="rounded-full bg-white/10 px-3 py-1.5 text-xs">
                Cancel
              </button>
              <button type="button" onClick={applyCrop} className="rounded-full bg-[#3F6F6E] px-3 py-1.5 text-xs">
                Apply crop
              </button>
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-xl space-y-3">
            <p className="text-xs text-[#C5C1B8]">
              Same value and notan study as the app. Squint blurs detail the way you tighten your eyes outdoors. Masses maps the big shapes.
            </p>
            <Segment
              value={mode}
              onChange={(next) => {
                const nextMode = next as StudioMode;
                setMode(nextMode);
                if (nextMode === "notan") setLevels(2);
                if (nextMode === "values" && levels === 2) setLevels(3);
              }}
              options={[
                { key: "original", label: "Original" },
                { key: "values", label: "Values" },
                { key: "notan", label: "Notan" },
              ]}
            />
            {mode === "values" ? (
              <Segment
                value={String(levels)}
                onChange={(key) => setLevels(Number(key) as 2 | 3 | 5 | 7)}
                options={[
                  { key: "2", label: "2" },
                  { key: "3", label: "3" },
                  { key: "5", label: "5" },
                  { key: "7", label: "7" },
                ]}
              />
            ) : null}
            {showLevels ? (
              <Slider label="Threshold" min={0.15} max={0.85} value={threshold} onChange={setThreshold} percent />
            ) : null}

            <Slider
              label="Squint"
              min={0}
              max={18}
              step={0.5}
              value={squint}
              onChange={setSquint}
              display={squint === 0 ? "off" : `${Math.round(squint)}px`}
            />

            <Segment
              value={String(masses)}
              onChange={(key) => setMasses(Number(key))}
              options={[
                { key: "0", label: "Masses off" },
                { key: "3", label: "3" },
                { key: "5", label: "5" },
                { key: "7", label: "7" },
              ]}
            />

            <div className="grid grid-cols-4 gap-2">
              <ToolButton
                label="Crop"
                onClick={() => {
                  setTool("crop");
                  if (stageSize.w) setCropBox(defaultCrop(stageSize.w, stageSize.h, cropAspect));
                }}
              />
              <ToolButton
                label={grid ? `Grid ${grid}` : "Grid"}
                onClick={() => setGrid((value) => (value === 0 ? 3 : value === 3 ? 4 : 0))}
              />
              <ToolButton label="Color" onClick={() => setTool("color")} />
              <ToolButton label="Flip" onClick={() => setFlipped((value) => !value)} />
            </div>

            <button
              type="button"
              onClick={downloadStudy}
              disabled={!ready || busy}
              className="w-full rounded-full bg-[#3F6F6E] px-4 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy ? "Preparing…" : "Download study"}
            </button>
            {referenceSlug ? (
              <Link
                href={`/community/publish?reference=${encodeURIComponent(referenceSlug)}`}
                className="block w-full rounded-full bg-[#C4A35A] px-4 py-3 text-center text-sm font-semibold text-white"
              >
                I painted this
              </Link>
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}

function CropFrame({ box }: { box: Box }) {
  return (
    <div
      className="pointer-events-none absolute z-10"
      style={{
        left: box.x,
        top: box.y,
        width: box.w,
        height: box.h,
        boxShadow: "0 0 0 9999px rgba(0,0,0,0.55)",
        outline: "2px solid #F8F7F2",
      }}
    >
      <span className="absolute left-1/3 top-0 h-full w-px bg-white/35" />
      <span className="absolute left-2/3 top-0 h-full w-px bg-white/35" />
      <span className="absolute top-1/3 left-0 h-px w-full bg-white/35" />
      <span className="absolute top-2/3 left-0 h-px w-full bg-white/35" />
      <Handle className="-left-1 -top-1" />
      <Handle className="-right-1 -top-1" />
      <Handle className="-left-1 -bottom-1" />
      <Handle className="-right-1 -bottom-1" />
    </div>
  );
}

function Handle({ className }: { className: string }) {
  return (
    <span
      className={`absolute h-5 w-5 rounded-[2px] border-[3px] border-white bg-transparent ${className}`}
      style={{ boxShadow: "0 0 0 1px rgba(0,0,0,0.4)" }}
    />
  );
}

function Segment({
  options,
  value,
  onChange,
}: {
  options: { key: string; label: string }[];
  value: string;
  onChange: (key: string) => void;
}) {
  return (
    <div className="flex rounded-xl bg-white/10 p-1">
      {options.map((option) => (
        <button
          key={option.key}
          type="button"
          onClick={() => onChange(option.key)}
          className={`flex-1 rounded-lg px-2 py-2 text-sm ${
            value === option.key ? "bg-white text-[#2A2E32]" : "text-[#D9D6CF]"
          }`}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

function ToolButton({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="rounded-xl bg-white/10 px-2 py-3 text-xs font-medium hover:bg-white/15"
    >
      {label}
    </button>
  );
}

function Slider({
  label,
  min,
  max,
  step = 0.01,
  value,
  onChange,
  percent,
  display,
}: {
  label: string;
  min: number;
  max: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  percent?: boolean;
  display?: string;
}) {
  return (
    <label className="flex items-center gap-3 text-sm">
      <span className="w-20 text-[#C5C1B8]">{label}</span>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
        className="flex-1 accent-[#3F6F6E]"
      />
      <span className="w-12 text-right text-xs">
        {display ?? (percent ? `${Math.round(value * 100)}%` : String(value))}
      </span>
    </label>
  );
}

function GridOverlay({ cols }: { cols: number }) {
  const lines = Array.from({ length: cols - 1 }, (_, i) => i + 1);
  return (
    <div className="pointer-events-none absolute inset-0 z-10">
      {lines.map((i) => (
        <span
          key={`v-${i}`}
          className="absolute top-0 h-full w-px bg-white/35"
          style={{ left: `${(i / cols) * 100}%` }}
        />
      ))}
      {lines.map((i) => (
        <span
          key={`h-${i}`}
          className="absolute left-0 h-px w-full bg-white/35"
          style={{ top: `${(i / cols) * 100}%` }}
        />
      ))}
    </div>
  );
}
