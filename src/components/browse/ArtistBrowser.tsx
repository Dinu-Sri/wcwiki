"use client";

import Link from "next/link";
import { Flag } from "@/components/Flag";
import { ARTIST_FILTERS, ARTIST_SORTS, type ListedArtist } from "@/lib/browse";
import { FilterBar, listName, useChosen } from "./FilterBar";
import { useTrail } from "./trail";

const lifespan = ({ birthYear, deathYear }: ListedArtist) => (birthYear && deathYear ? `${birthYear}–${deathYear}` : birthYear ? `b. ${birthYear}` : null);

export function ArtistBrowser({ artists }: { artists: ListedArtist[] }) {
  const { asked, chips, shown } = useChosen(artists, ARTIST_FILTERS, ARTIST_SORTS);
  const trail = useTrail(listName("Artists", chips));
  return (
    <div {...trail}>
      <FilterBar items={artists} filters={ARTIST_FILTERS} sorts={ARTIST_SORTS} asked={asked} chips={chips} count={`${shown.length} artist${shown.length === 1 ? "" : "s"}`} />
      {shown.length ? null : <p className="py-12 text-center text-muted">No artist matches all of these. Remove a filter above to see more.</p>}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {shown.map((artist) => (
          // The name covers the whole card, and the number of paintings stays a link of its own.
          <div key={artist.id} className="group relative flex gap-4 p-4 rounded-xl bg-card border border-border hover:border-primary/30 hover:shadow-md transition-all duration-200">
            {artist.photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={artist.photo} alt="" className="w-16 h-16 rounded-xl object-cover shrink-0" loading="lazy" />
            ) : <div aria-hidden="true" className="w-16 h-16 rounded-xl bg-accent shrink-0 flex items-center justify-center text-muted text-xl font-medium">{artist.name.charAt(0)}</div>}
            <div className="min-w-0">
              <h2 className="font-medium text-foreground group-hover:text-primary transition-colors truncate">
                <Link href={`/artists/${artist.slug}`} className="after:absolute after:inset-0 after:rounded-xl focus-visible:outline-none focus-visible:after:outline-3 focus-visible:after:outline-primary">{artist.name}</Link>
              </h2>
              <p className="text-xs text-muted mt-0.5 flex items-center gap-1.5">
                <Flag flag={artist.flag} />
                <span>{[artist.nationality, lifespan(artist)].filter(Boolean).join(" · ")}</span>
              </p>
              {artist.styles.length > 0 ? <p className="text-xs text-muted mt-1 truncate">{artist.styles.join(", ")}</p> : null}
              {artist.paintings ? (
                <Link href={`/artists/${artist.slug}/paintings`} aria-label={`${artist.paintings} paintings by ${artist.name}`}
                  className="relative z-10 inline-flex items-center min-h-8 -mb-2 text-xs font-medium text-primary hover:underline">{artist.paintings} painting{artist.paintings === 1 ? "" : "s"}</Link>
              ) : <p className="text-xs text-muted mt-1">No paintings yet</p>}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
