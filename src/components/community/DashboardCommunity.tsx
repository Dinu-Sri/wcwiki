"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { CommunityCard } from "@/components/community/CommunityCard";
import type { serializeCommunityArtwork } from "@/lib/community";

type Artwork = ReturnType<typeof serializeCommunityArtwork>;

export function DashboardCommunity() {
  const [works, setWorks] = useState<Artwork[]>([]);
  const [saved, setSaved] = useState<Artwork[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    Promise.all([
      fetch("/api/v1/app/me/artworks").then((res) => res.json()),
      fetch("/api/v1/app/me/community-saves").then((res) => res.json()),
    ])
      .then(([worksJson, savedJson]) => {
        setWorks(Array.isArray(worksJson.data) ? worksJson.data : []);
        setSaved(Array.isArray(savedJson.data) ? savedJson.data : []);
      })
      .catch(() => {
        setWorks([]);
        setSaved([]);
      })
      .finally(() => setLoaded(true));
  }, []);

  if (!loaded) return null;

  return (
    <>
      <div className="mb-8">
        <div className="mb-3 flex items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-foreground">My paintings</h2>
            <p className="text-xs text-muted">
              Published from the website or the wcWIKI app. Same account, same works.
            </p>
          </div>
          <Link href="/community/publish" className="text-xs text-primary hover:underline">
            Share a painting
          </Link>
        </div>
        {works.length === 0 ? (
          <p className="rounded-xl border border-border bg-card px-4 py-5 text-sm text-muted">
            You have not published a watercolor yet. Studio studies stay private until you share.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {works.map((artwork) => (
              <CommunityCard key={artwork.id} artwork={artwork} compact />
            ))}
          </div>
        )}
      </div>

      {saved.length > 0 ? (
        <div className="mb-8">
          <div className="mb-3 flex items-center justify-between gap-3">
            <h2 className="text-lg font-semibold text-foreground">Saved community paintings</h2>
            <Link href="/community" className="text-xs text-primary hover:underline">
              Browse community
            </Link>
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            {saved.map((artwork) => (
              <CommunityCard key={artwork.id} artwork={artwork} compact />
            ))}
          </div>
        </div>
      ) : null}
    </>
  );
}
