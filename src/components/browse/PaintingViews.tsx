"use client";

import type { Picture } from "@/lib/browse";
import { OpenPicture, PictureSet } from "./PictureSet";

/** The painting at the top of its page, with its other views. Both open the viewer. */
export function PaintingViews({ picture, pictures, views }: { picture: Picture; pictures: Picture[]; views: number }) {
  if (!picture.image) return null;
  const others = pictures.filter(({ id }) => id.startsWith(`${picture.id}-`));
  return (
    <PictureSet pictures={pictures} label={`Paintings by ${picture.artist}`}>
      <OpenPicture id={picture.id} title={picture.title} className="block w-full mb-8 rounded-2xl overflow-hidden bg-accent shadow-md cursor-zoom-in">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={picture.image} alt={picture.title} className="w-full max-h-[70vh] object-contain mx-auto" />
      </OpenPicture>
      {views > 1 ? (
        <section className="mb-10">
          <h2 className="text-xl font-semibold text-foreground mb-4">More Views</h2>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
            {others.map((view) => (
              <OpenPicture key={view.id} id={view.id} title={view.title} className="aspect-square rounded-xl overflow-hidden bg-accent cursor-zoom-in">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={view.image!} alt={view.title} className="w-full h-full object-cover" loading="lazy" />
              </OpenPicture>
            ))}
          </div>
        </section>
      ) : null}
    </PictureSet>
  );
}
