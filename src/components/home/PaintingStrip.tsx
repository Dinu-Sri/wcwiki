"use client";

import { useState } from "react";
import type { Picture } from "@/lib/browse";
import { OpenPicture } from "@/components/browse/PictureSet";

/** How long one painting takes to move out of its place. */
const SECONDS_EACH = 22;

function Thumbs({ pictures, copy }: { pictures: Picture[]; copy?: boolean }) {
  return (
    // The second copy only fills the gap while the first moves out, so nobody has to tab or listen through it.
    <ul className="painting-strip-half" aria-hidden={copy} inert={copy}>
      {pictures.map((picture, index) => (
        <li key={picture.id} className="shrink-0">
          <OpenPicture id={picture.id} title={`${picture.title} by ${picture.artist}`}
            className="group relative block cursor-pointer focus-visible:outline-none">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={picture.image!} alt="" loading={copy || index > 5 ? "lazy" : "eager"} decoding="async" draggable={false} className="painting-strip-picture" />
            {/* In the middle, because the edges fade out. */}
            <span className="absolute inset-x-3 top-1/2 -translate-y-1/2 rounded-lg bg-black/70 px-3 py-2 text-center text-xs leading-snug text-white opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 group-focus-visible:outline-3 group-focus-visible:outline-white transition-opacity">
              <span className="block font-medium line-clamp-2">{picture.title}</span>
              <span className="block line-clamp-2">{picture.credit ?? picture.artist}</span>
            </span>
          </OpenPicture>
        </li>
      ))}
    </ul>
  );
}

/**
 * Paintings that drift across the home page and fade into it above and below.
 * It stops under the pointer, with the button, and for people who asked for less motion.
 */
export function PaintingStrip({ pictures }: { pictures: Picture[] }) {
  const [paused, setPaused] = useState(false);
  if (pictures.length < 8) return null;
  return (
    <section aria-label="Paintings on wcWIKI" className="painting-band relative w-full">
      <div className="painting-strip" data-paused={paused || undefined}>
        <div className="painting-strip-track" style={{ animationDuration: `${pictures.length * SECONDS_EACH}s` }}>
          <Thumbs pictures={pictures} />
          <Thumbs pictures={pictures} copy />
        </div>
      </div>
      <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Move the paintings" : "Stop the paintings"}
        className="painting-strip-button absolute right-3 sm:right-6 bottom-1 w-11 h-11 rounded-full border border-border bg-card/90 text-foreground flex items-center justify-center cursor-pointer hover:border-primary/50 focus-visible:outline-3 focus-visible:outline-primary">
        <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true"><path d={paused ? "M8 5v14l11-7z" : "M7 5h4v14H7zM13 5h4v14h-4z"} /></svg>
      </button>
    </section>
  );
}
