"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useRef, useState } from "react";
import { useZoom } from "@/hooks/useZoom";
import { type Picture, stepFrom } from "@/lib/browse";

const SWIPE = 50;

const Icon = ({ d }: { d: string }) => (
  <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d={d} />
  </svg>
);
const round = "w-11 h-11 flex items-center justify-center rounded-full bg-white/10 hover:bg-white/25 text-white transition-colors cursor-pointer disabled:opacity-40 disabled:cursor-default";

/** The whole screen for one picture of a set. Arrow keys, buttons and swipes move through the set. `details` takes the place of the painting links. */
export function PictureViewer({ pictures, id, label, noun = "painting", details, onMove, onClose }: {
  pictures: Picture[]; id: string; label: string; noun?: string; details?: (picture: Picture) => ReactNode; onMove: (id: string) => void; onClose: () => void;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const closeButton = useRef<HTMLButtonElement>(null);
  const swipe = useRef<{ x: number; y: number } | null>(null);
  const [failed, setFailed] = useState<string | null>(null);
  const { scale, translateX, translateY, containerRef, zoomIn, zoomOut, reset, isZoomed } = useZoom();
  const index = pictures.findIndex((picture) => picture.id === id);
  const picture = pictures[index];
  const many = pictures.length > 1;

  const move = useCallback((by: 1 | -1) => {
    reset();
    onMove(stepFrom(pictures.map((item) => item.id), id, by));
  }, [id, onMove, pictures, reset]);

  useEffect(() => {
    const element = dialog.current;
    element?.showModal();
    closeButton.current?.focus();
    const before = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = before;
      element?.close();
    };
  }, []);

  useEffect(() => {
    const press = (event: KeyboardEvent) => {
      if (event.ctrlKey || event.metaKey || event.altKey) return;
      if (event.key === "ArrowLeft" && many) move(-1);
      else if (event.key === "ArrowRight" && many) move(1);
      else if (event.key === "+" || event.key === "=") zoomIn();
      else if (event.key === "-") zoomOut();
      else if (event.key === "0") reset();
      else return;
      event.preventDefault();
    };
    window.addEventListener("keydown", press);
    return () => window.removeEventListener("keydown", press);
  }, [many, move, reset, zoomIn, zoomOut]);

  // The pictures on both sides load early, so that moving does not wait.
  useEffect(() => {
    for (const by of [1, -1] as const) {
      const next = pictures.find((item) => item.id === stepFrom(pictures.map((one) => one.id), id, by));
      if (next?.full && next.id !== id) new Image().src = next.full;
    }
  }, [id, pictures]);

  const caption = picture.year ? `${picture.title}, ${picture.year}` : picture.title;
  return (
    <dialog ref={dialog} aria-label={label} onCancel={(event) => { event.preventDefault(); onClose(); }}
      className="fixed inset-0 m-0 w-full h-dvh max-w-none max-h-none bg-[#11181b] text-white p-0 overflow-hidden backdrop:bg-black">
      <div className="h-full grid grid-rows-[auto_minmax(0,1fr)_auto] lg:grid-rows-[auto_minmax(0,1fr)] lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div className="lg:col-span-2 flex items-center gap-2 px-3 sm:px-4 py-2">
          <p className="flex-1 min-w-0 truncate text-sm text-white/80">
            {label}{many ? <span className="tabular-nums"> · {index + 1} of {pictures.length}</span> : null}
          </p>
          <button type="button" className={`${round} hidden sm:flex`} onClick={zoomOut} disabled={!isZoomed} aria-label="Zoom out"><Icon d="M20 12H4" /></button>
          <button type="button" className={`${round} hidden sm:flex`} onClick={zoomIn} aria-label="Zoom in"><Icon d="M12 4v16m8-8H4" /></button>
          <button type="button" className={round} onClick={onClose} aria-label="Close" ref={closeButton}><Icon d="M6 18L18 6M6 6l12 12" /></button>
        </div>

        <div className="relative min-h-0">
          <div ref={containerRef} className="absolute inset-0 overflow-hidden flex items-center justify-center px-2 sm:px-20 pb-2 touch-none"
            style={{ cursor: isZoomed ? "grab" : "default" }}
            onClick={(event) => event.target === event.currentTarget && !isZoomed && onClose()}
            onTouchStart={({ touches }) => { swipe.current = !isZoomed && touches.length === 1 ? { x: touches[0].clientX, y: touches[0].clientY } : null; }}
            onTouchEnd={({ changedTouches }) => {
              const touch = changedTouches[0];
              const start = swipe.current;
              swipe.current = null;
              if (!start || !many) return;
              const across = touch.clientX - start.x;
              if (Math.abs(across) > SWIPE && Math.abs(across) > Math.abs(touch.clientY - start.y)) move(across < 0 ? 1 : -1);
            }}>
            {picture.full && failed !== picture.id ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img key={picture.id} src={picture.full} alt={picture.title} draggable={false} onError={() => setFailed(picture.id)}
                className="max-w-full max-h-full object-contain select-none"
                style={{ transform: `translate(${translateX}px, ${translateY}px) scale(${scale})` }} />
            ) : <p className="text-white/70">This picture could not be shown.</p>}
          </div>
          {many ? (
            <>
              <button type="button" className={`${round} absolute left-2 sm:left-4 top-1/2 -translate-y-1/2 bg-black/45`} onClick={() => move(-1)} aria-label={`Previous ${noun}`}><Icon d="M15 19l-7-7 7-7" /></button>
              <button type="button" className={`${round} absolute right-2 sm:right-4 top-1/2 -translate-y-1/2 bg-black/45`} onClick={() => move(1)} aria-label={`Next ${noun}`}><Icon d="M9 5l7 7-7 7" /></button>
            </>
          ) : null}
        </div>

        <div key={picture.id} className="max-h-[34dvh] lg:max-h-none overflow-y-auto px-4 lg:px-6 pt-3 lg:pt-6 pb-5 space-y-2.5 bg-[#1a2427]">
          <div aria-live="polite">
            <h2 className="text-lg lg:text-xl font-semibold leading-snug">{caption}</h2>
            <p className="text-white/80">{picture.artist}</p>
          </div>
          {picture.creditLine ? <p className="text-sm text-white/70">{picture.creditLine}</p> : null}
          {details ? null : <div className="flex flex-wrap gap-x-5 text-sm font-medium">
            {picture.href ? <Link href={picture.href} className="inline-flex items-center min-h-11 text-[#a9d5e2] hover:underline">About this painting</Link> : null}
            {picture.artistSlug ? <Link href={`/artists/${picture.artistSlug}/paintings`} className="inline-flex items-center min-h-11 text-[#a9d5e2] hover:underline">All paintings by {picture.artist}</Link> : null}
          </div>}
          {picture.note ? <p className="text-[0.95rem] leading-relaxed text-white/85 whitespace-pre-line">{picture.note}</p> : null}
          {details?.(picture)}
        </div>
      </div>
    </dialog>
  );
}
