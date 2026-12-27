import type { Picture } from "@/lib/browse";
import { PictureLink } from "./PictureSet";

export const pictureGrid = "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 gap-3";

export function PictureCard({ picture, showArtist = true, line: given }: { picture: Picture; showArtist?: boolean; line?: string }) {
  const line = given ?? [showArtist && picture.artist, picture.year].filter(Boolean).join(" · ");
  return (
    <PictureLink picture={picture}
      className="group block rounded-xl overflow-hidden bg-card border border-border hover:border-primary/30 hover:shadow-lg transition-all duration-200 focus-visible:outline-3 focus-visible:outline-offset-2 focus-visible:outline-primary">
      <div className="aspect-square bg-accent overflow-hidden">
        {picture.image ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img src={picture.image} alt={picture.title} loading="lazy"
            className="w-full h-full object-cover motion-safe:group-hover:scale-105 transition-transform duration-300" />
        ) : <div className="w-full h-full flex items-center justify-center text-xs text-muted">No picture yet</div>}
      </div>
      <div className="px-2 py-2">
        <h3 className="text-xs font-medium text-foreground truncate">{picture.title}</h3>
        {line ? <p className="text-xs text-muted truncate">{line}</p> : null}
        {picture.credit ? <p className="text-[11px] leading-snug text-muted line-clamp-2">{picture.credit}</p> : null}
      </div>
    </PictureLink>
  );
}
