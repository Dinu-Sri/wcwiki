"use client";

import { useSearchParams } from "next/navigation";
import { useEffect, useMemo, useRef } from "react";
import { FilterBar, listName, useChosen } from "@/components/browse/FilterBar";
import { PictureCard, pictureGrid } from "@/components/browse/PictureCard";
import { useTrail } from "@/components/browse/trail";
import { withQuery } from "@/lib/browse";
import { type ListedReference, REFERENCE_FILTERS, REFERENCE_SORTS, searchReferences } from "@/lib/reference-browse";
import { ReferenceSet } from "./ReferenceSet";

const PAGE = 60;
const put = (changes: Record<string, string | null>) =>
  window.history.replaceState(null, "", location.pathname + withQuery(location.search, { ...changes, view: null }));

/** Reference photos to search, filter, sort and open. */
export function ReferenceBrowser({ photos }: { photos: ListedReference[] }) {
  const query = useSearchParams();
  const text = query?.get("q") ?? "";
  // Kept in the address, so that the way back finds the same place in a long list.
  const room = Math.max(PAGE, Math.min(Number(query?.get("show")) || 0, 5000));
  const found = useMemo(() => searchReferences(photos, text), [photos, text]);
  const { asked, chips, shown } = useChosen(found, REFERENCE_FILTERS, REFERENCE_SORTS);
  const label = listName("Painting References", text.trim() ? [{ label: `“${text.trim()}”` }, ...chips] : chips);
  const trail = useTrail(label);
  // A tag chosen in the viewer changes the search from outside the box.
  const box = useRef<HTMLInputElement>(null);
  useEffect(() => {
    if (box.current && box.current !== document.activeElement) box.current.value = text;
  }, [text]);
  const rest = shown.length - room;
  return (
    <div {...trail}>
      <input type="search" aria-label="Search reference photos" placeholder="Search clouds, flowers, lakes..." defaultValue={text} ref={box}
        onChange={(event) => put({ q: event.target.value, show: null })}
        className="w-full min-h-11 mb-3 rounded-lg border border-border bg-card px-3 text-base sm:text-sm focus-visible:outline-3 focus-visible:outline-primary" />
      <FilterBar items={found} filters={REFERENCE_FILTERS} sorts={REFERENCE_SORTS} asked={asked} chips={chips} count={`${shown.length} photo${shown.length === 1 ? "" : "s"}`} />
      <ReferenceSet photos={shown} label={label}>
        {shown.length ? (
          <div className={pictureGrid}>{shown.slice(0, room).map((photo) => <PictureCard key={photo.id} picture={photo} line={photo.city ?? photo.country ?? photo.category?.label} />)}</div>
        ) : <p className="py-12 text-center text-muted">No photo matches all of these. Remove a filter or change the words above to see more.</p>}
      </ReferenceSet>
      {rest > 0 ? (
        <button type="button" onClick={() => put({ show: String(room + PAGE) })}
          className="block mx-auto mt-6 min-h-11 px-6 rounded-xl border border-border bg-card text-sm font-medium text-foreground hover:bg-accent cursor-pointer">
          Show {Math.min(rest, PAGE)} more
        </button>
      ) : null}
    </div>
  );
}
