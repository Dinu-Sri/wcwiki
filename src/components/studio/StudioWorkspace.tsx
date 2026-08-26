"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { applyValueStudy, toHex, type StudioMode } from "@/lib/studio";

type Props = {
  title: string;
  imageUrl: string;
  backHref: string;
  backLabel: string;
};

type Crop = { x: number; y: number; w: number; h: number };
type Sample = { hex: string; r: number; g: number; b: number };

const ASPECTS = [
  { label: "Free", value: 0 },
  { label: "1:1", value: 1 },
  { label: "4:3", value: 4 / 3 },
  { label: "3:2", value: 3 / 2 },
  { label: "16:9", value: 16 / 9 },
];

export function StudioWorkspace({ title, imageUrl, backHref, backLabel }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const sourceRef = useRef<HTMLCanvasElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const [mode, setMode] = useState<StudioMode>("values");
  const [levels, setLevels] = useState<2 | 3 | 5 | 7>(3);
  const [threshold, setThreshold] = useState(0.58);
  const [flipped, setFlipped] = useState(false);
  const [grid, setGrid] = useState(0);
  const [tool, setTool] = useState<"none" | "crop" | "color">("none");
  const [crop, setCrop] = useState<Crop | null>(null);
  const [cropAspect, setCropAspect] = useState(0);
  const [sampled, setSampled] = useState<Sample | null>(null);
  const [palette, setPalette] = useState<Sample[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  const [busy, setBusy] = useState(false);

  const draw = useCallback(() => {
    const canvas = canvasRef.current;
    const source = sourceRef.current;
    const stage = stageRef.current;
    if (!canvas || !source || !stage) return;

    const stageW = stage.clientWidth;
    const stageH = stage.clientHeight;
    if (stageW < 8 || stageH < 8) return;

    const sx = crop?.x ?? 0;
    const sy = crop?.y ?? 0;
    const sw = crop?.w ?? source.width;
    const sh = crop?.h ?? source.height;
    const scale = Math.min(stageW / sw, stageH / sh);
    const dw = Math.max(1, Math.round(sw * scale));
    const dh = Math.max(1, Math.round(sh * scale));

    canvas.width = dw;
    canvas.height = dh;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    ctx.save();
    if (flipped) {
      ctx.translate(dw, 0);
      ctx.scale(-1, 1);
    }
    ctx.drawImage(source, sx, sy, sw, sh, 0, 0, dw, dh);
    ctx.restore();

    if (mode !== "original") {
      const image = ctx.getImageData(0, 0, dw, dh);
      applyValueStudy(image.data, mode, levels, threshold);
      ctx.putImageData(image, 0, 0);
    }
  }, [crop, flipped, levels, mode, threshold]);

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
      imageRef.current = image;
      setCrop({ x: 0, y: 0, w, h });
      setReady(true);
      setError(null);
    };
    image.onerror = () => setError("Could not load this image for Studio.");
    image.src = imageUrl;
  }, [imageUrl]);

  useEffect(() => {
    if (!ready) return;
    draw();
  }, [draw, ready]);

  useEffect(() => {
    if (!ready) return;
    const onResize = () => draw();
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, [draw, ready]);

  function sampleAt(clientX: number, clientY: number) {
    const canvas = canvasRef.current;
    const source = sourceRef.current;
    if (!canvas || !source || !crop) return;
    const rect = canvas.getBoundingClientRect();
    let x = ((clientX - rect.left) / rect.width) * canvas.width;
    const y = ((clientY - rect.top) / rect.height) * canvas.height;
    if (flipped) x = canvas.width - x;
    const srcX = Math.round(crop.x + (x / canvas.width) * crop.w);
    const srcY = Math.round(crop.y + (y / canvas.height) * crop.h);
    const ctx = source.getContext("2d");
    if (!ctx) return;
    const size = 6;
    const ox = Math.max(0, Math.min(source.width - size, srcX - 3));
    const oy = Math.max(0, Math.min(source.height - size, srcY - 3));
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
    const sample = {
      r: Math.round(r / n),
      g: Math.round(g / n),
      b: Math.round(b / n),
      hex: "",
    };
    sample.hex = toHex(sample.r, sample.g, sample.b);
    setSampled(sample);
    setPalette((current) => {
      if (current.some((item) => item.hex === sample.hex)) return current;
      return [sample, ...current].slice(0, 8);
    });
  }

  function applyCropBox(next: Crop) {
    const source = sourceRef.current;
    if (!source) return;
    const clamped = {
      x: Math.max(0, Math.min(source.width - 8, Math.round(next.x))),
      y: Math.max(0, Math.min(source.height - 8, Math.round(next.y))),
      w: Math.max(8, next.w),
      h: Math.max(8, next.h),
    };
    clamped.w = Math.min(clamped.w, source.width - clamped.x);
    clamped.h = Math.min(clamped.h, source.height - clamped.y);
    if (cropAspect > 0) {
      clamped.h = Math.round(clamped.w / cropAspect);
      if (clamped.y + clamped.h > source.height) {
        clamped.h = source.height - clamped.y;
        clamped.w = Math.round(clamped.h * cropAspect);
      }
    }
    setCrop(clamped);
  }

  function resetCrop() {
    const source = sourceRef.current;
    if (!source) return;
    setCrop({ x: 0, y: 0, w: source.width, h: source.height });
  }

  function downloadStudy() {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setBusy(true);
    canvas.toBlob((blob) => {
      setBusy(false);
      if (!blob) return;
      const url = URL.createObjectURL(blob);
      const link = document.createElement("a");
      link.href = url;
      link.download = `${title.replace(/[^\w]+/g, "-").toLowerCase()}-${mode}-study.png`;
      link.click();
      URL.revokeObjectURL(url);
    }, "image/png");
  }

  const cropMode = tool === "crop";
  const colorMode = tool === "color";
  const showLevels = mode !== "original";

  return (
    <div className="flex min-h-screen flex-col bg-[#2A2E32] text-[#F8F7F2]">
      <header className="flex items-center gap-3 px-4 py-3">
        <Link href={backHref} className="text-sm text-[#D9D6CF] hover:text-white">
          ← {backLabel}
        </Link>
        <h1 className="min-w-0 flex-1 truncate text-center text-sm font-medium">
          {cropMode ? "Crop" : colorMode ? "Sample color" : title}
        </h1>
        {cropMode ? (
          <button type="button" onClick={() => setTool("none")} className="text-sm text-[#7FB3B0]">
            Done
          </button>
        ) : colorMode ? (
          <button type="button" onClick={() => setTool("none")} className="text-sm text-[#7FB3B0]">
            Done
          </button>
        ) : (
          <span className="w-10" />
        )}
      </header>

      <div ref={stageRef} className="relative flex min-h-[42vh] flex-1 items-center justify-center px-3">
        {error ? <p className="text-sm text-red-300">{error}</p> : null}
        <canvas
          ref={canvasRef}
          className="max-h-full max-w-full rounded-lg shadow-2xl"
          onClick={(event) => {
            if (colorMode) sampleAt(event.clientX, event.clientY);
          }}
          style={{ cursor: colorMode ? "crosshair" : "default" }}
        />
        {grid > 1 && ready ? (
          <GridOverlay cols={grid} canvas={canvasRef.current} />
        ) : null}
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
            <p className="text-sm text-[#C5C1B8]">Choose a frame, then nudge with the buttons. Same crop idea as the app.</p>
            <div className="flex flex-wrap gap-2">
              {ASPECTS.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  onClick={() => {
                    setCropAspect(item.value);
                    if (crop && item.value > 0) applyCropBox({ ...crop, h: crop.w / item.value });
                  }}
                  className={`rounded-full px-3 py-1.5 text-xs ${
                    cropAspect === item.value ? "bg-white text-[#2A2E32]" : "bg-white/10"
                  }`}
                >
                  {item.label}
                </button>
              ))}
            </div>
            <div className="flex flex-wrap gap-2 text-xs">
              <CropNudge label="In" onClick={() => crop && applyCropBox({ x: crop.x + 16, y: crop.y + 16, w: crop.w - 32, h: crop.h - 32 })} />
              <CropNudge label="Out" onClick={() => crop && applyCropBox({ x: crop.x - 16, y: crop.y - 16, w: crop.w + 32, h: crop.h + 32 })} />
              <CropNudge label="Reset" onClick={resetCrop} />
            </div>
          </div>
        ) : (
          <div className="mx-auto max-w-xl space-y-3">
            <p className="text-xs text-[#C5C1B8]">Same value and notan study as the wcWIKI app. Nothing is uploaded until you publish a painting.</p>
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
              <label className="flex items-center gap-3 text-sm">
                <span className="w-20 text-[#C5C1B8]">Threshold</span>
                <input
                  type="range"
                  min={0.15}
                  max={0.85}
                  step={0.01}
                  value={threshold}
                  onChange={(event) => setThreshold(Number(event.target.value))}
                  className="flex-1 accent-[#3F6F6E]"
                />
                <span className="w-10 text-right text-xs">{Math.round(threshold * 100)}%</span>
              </label>
            ) : null}

            <div className="grid grid-cols-4 gap-2">
              <ToolButton label="Crop" onClick={() => setTool("crop")} />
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
          </div>
        )}
      </section>
    </div>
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

function CropNudge({ label, onClick }: { label: string; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="rounded-full bg-white/10 px-3 py-1.5">
      {label}
    </button>
  );
}

function GridOverlay({ cols, canvas }: { cols: number; canvas: HTMLCanvasElement | null }) {
  if (!canvas) return null;
  const lines = Array.from({ length: cols - 1 }, (_, i) => i + 1);
  return (
    <div
      className="pointer-events-none absolute"
      style={{
        width: canvas.clientWidth,
        height: canvas.clientHeight,
        left: "50%",
        top: "50%",
        transform: "translate(-50%, -50%)",
      }}
    >
      {lines.map((i) => (
        <span
          key={`v-${i}`}
          className="absolute top-0 h-full w-px bg-white/45"
          style={{ left: `${(i / cols) * 100}%` }}
        />
      ))}
      {lines.map((i) => (
        <span
          key={`h-${i}`}
          className="absolute left-0 h-px w-full bg-white/45"
          style={{ top: `${(i / cols) * 100}%` }}
        />
      ))}
    </div>
  );
}
