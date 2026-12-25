"use client";

import { useState } from "react";
import type { Picture } from "@/lib/browse";
import { OpenPicture, PictureSet } from "@/components/browse/PictureSet";

const height = "h-24 sm:h-32 md:h-36";

function Thumbs({ pictures, copy }: { pictures: Picture[]; copy?: boolean }) {
  return (
    // The second copy only fills the gap while the first moves out, so nobody has to tab or listen through it.
    <ul className="painting-strip-half" aria-hidden={copy} inert={copy}>
      {pictures.map((picture) => (
        <li key={picture.id} className="shrink-0">
          <OpenPicture id={picture.id} title={`${picture.title} by ${picture.artist}`}
            className="group relative block rounded-lg overflow-hidden bg-accent cursor-pointer focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={picture.image!} alt="" loading="lazy" decoding="async" draggable={false} className={`${height} aspect-[4/3] object-cover`} />
            <span className="absolute inset-x-0 bottom-0 px-2 pt-6 pb-1.5 text-left text-xs text-white truncate bg-gradient-to-t from-black/75 to-transparent opacity-0 group-hover:opacity-100 group-focus-visible:opacity-100 transition-opacity">
              {picture.credit ?? picture.artist}
            </span>
          </OpenPicture>
        </li>
      ))}
    </ul>
  );
}

/** Paintings that drift across the home page. It stops under the pointer, with the button, and for people who asked for less motion. */
export function PaintingStrip({ pictures }: { pictures: Picture[] }) {
  const [paused, setPaused] = useState(false);
  if (pictures.length < 8) return null;
  return (
    <PictureSet pictures={pictures} label="Paintings on wcWIKI">
      <section aria-label="Paintings on wcWIKI" className="relative w-full">
        <div className="painting-strip" data-paused={paused || undefined}>
          <div className="painting-strip-track" style={{ animationDuration: `${pictures.length * 5}s` }}>
            <Thumbs pictures={pictures} />
            <Thumbs pictures={pictures} copy />
          </div>
        </div>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Move the paintings" : "Stop the paintings"}
          className="painting-strip-button absolute right-2 bottom-2 w-9 h-9 rounded-full bg-black/55 text-white flex items-center justify-center cursor-pointer">
          <svg viewBox="0 0 24 24" className="w-4 h-4" fill="currentColor" aria-hidden="true"><path d={paused ? "M8 5v14l11-7z" : "M7 5h4v14H7zM13 5h4v14h-4z"} /></svg>
        </button>
      </section>
    </PictureSet>
  );
}
