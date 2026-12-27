"use client";

import Link from "next/link";
import { type ReactNode, useCallback, useEffect, useState } from "react";
import { PictureSet } from "@/components/browse/PictureSet";
import type { Picture } from "@/lib/browse";
import { type ListedReference, photographerValue } from "@/lib/reference-browse";
import type { ReferenceExtras } from "@/lib/reference-extras";
import { ReferenceSaveButton } from "./ReferenceSaveButton";

const link = "inline-flex items-center min-h-11 text-[#a9d5e2] hover:underline";
const button = "rounded-xl px-4 py-2.5 text-center text-sm font-medium transition-colors";

function Details({ photo }: { photo: ListedReference }) {
  const [extras, setExtras] = useState<ReferenceExtras | null>(null);
  useEffect(() => {
    const stop = new AbortController();
    fetch(`/api/painting-references/${photo.id}`, { signal: stop.signal })
      .then((response) => (response.ok ? response.json() : null)).then(setExtras).catch(() => undefined);
    return () => stop.abort();
  }, [photo.id]);
  const publish = `/community/publish?reference=${encodeURIComponent(photo.slug)}`;
  return (
    <div className="space-y-4 pt-1">
      <div className="grid gap-2">
        <Link href={`/studio/${photo.slug}`} className={`${button} bg-primary text-white hover:bg-primary-hover`}>Study this photo</Link>
        <ReferenceSaveButton key={extras ? "ready" : "waiting"} waiting={!extras} referenceId={photo.id} signedIn={extras?.signedIn ?? true}
          initialSaved={extras?.saved ?? false} initialCount={extras?.saves ?? photo.saves} />
        <a href={photo.download} download className={`${button} border border-white/25 text-white hover:bg-white/10`}>Download</a>
      </div>
      <div className="flex flex-wrap gap-x-5 text-sm font-medium">
        {photo.href ? <Link href={photo.href} className={link}>All details and attribution</Link> : null}
        {photo.category ? <Link href={`/painting-references?category=${photo.category.value}`} className={link}>More in {photo.category.label}</Link> : null}
        <Link href={`/painting-references?by=${photographerValue(photo)}`} className={link}>More by {photo.artist}</Link>
      </div>
      <section>
        <h3 className="font-semibold mb-2">Paintings from this photo</h3>
        {extras?.paintings.length ? (
          <ul className="grid grid-cols-3 gap-2 mb-1">
            {extras.paintings.map((painting) => (
              <li key={painting.slug}>
                <Link href={`/community/${painting.slug}`} className="block text-xs text-white/80 hover:text-white">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={painting.image} alt={painting.title} loading="lazy" className="aspect-square w-full rounded-lg object-cover mb-1" />
                  <span className="block truncate">{painting.artist}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : extras ? <p className="text-sm text-white/70">No one has shared a painting of it yet.</p> : null}
        <Link href={publish} className={`${link} text-sm font-medium`}>I painted this</Link>
      </section>
      {photo.tags.length ? (
        <ul aria-label="Tags" className="flex flex-wrap gap-1.5">
          {photo.tags.map((tag) => (
            <li key={tag}><Link href={`/painting-references?q=${encodeURIComponent(tag)}`} className="block rounded-full bg-white/10 hover:bg-white/20 px-3 py-1.5 text-xs text-white/85">{tag}</Link></li>
          ))}
        </ul>
      ) : null}
    </div>
  );
}

/** Reference photos that open in the same viewer as paintings, with what a painter can do with each photo. */
export function ReferenceSet({ photos, label, children }: { photos: ListedReference[]; label: string; children: ReactNode }) {
  const details = useCallback((picture: Picture) => <Details key={picture.id} photo={picture as ListedReference} />, []);
  return <PictureSet pictures={photos} label={label} noun="photo" details={details}>{children}</PictureSet>;
}
