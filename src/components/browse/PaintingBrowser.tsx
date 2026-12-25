"use client";

import { useMemo } from "react";
import { PAINTING_FILTERS, PAINTING_SORTS, type Picture } from "@/lib/browse";
import { FilterBar, listName, useChosen } from "./FilterBar";
import { PictureCard, pictureGrid } from "./PictureCard";
import { PictureSet } from "./PictureSet";
import { useTrail } from "./trail";

const OF_ONE_ARTIST = PAINTING_FILTERS.filter(({ name }) => name === "period");
const SORTS_OF_ONE_ARTIST = PAINTING_SORTS.filter(({ value }) => value !== "artist");

/** Paintings to filter, sort and open. `artist` is set when they are all by one artist. */
export function PaintingBrowser({ pictures, artist }: { pictures: Picture[]; artist?: string }) {
  const filters = artist ? OF_ONE_ARTIST : PAINTING_FILTERS;
  const sorts = artist ? SORTS_OF_ONE_ARTIST : PAINTING_SORTS;
  const { asked, chips, shown } = useChosen(pictures, filters, sorts);
  const label = listName(artist ? `Paintings by ${artist}` : "Paintings", chips);
  const trail = useTrail(label);
  const count = useMemo(() => `${shown.length} painting${shown.length === 1 ? "" : "s"}`, [shown.length]);
  return (
    <div {...trail}>
      <FilterBar items={pictures} filters={filters} sorts={sorts} asked={asked} chips={chips} count={count} />
      <PictureSet pictures={shown} label={label}>
        {shown.length ? (
          <div className={pictureGrid}>{shown.map((picture) => <PictureCard key={picture.id} picture={picture} showArtist={!artist} />)}</div>
        ) : <p className="py-12 text-center text-muted">No painting matches all of these. Remove a filter above to see more.</p>}
      </PictureSet>
    </div>
  );
}
