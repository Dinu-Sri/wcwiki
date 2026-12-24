"use client";

import type { ClaimStatus } from "@prisma/client";
import Link from "next/link";
import { useLoaded } from "@/components/admin/profiles/useLoaded";

type Claim = { status: ClaimStatus; keeps: boolean; artist: { name: string; slug: string } };

/** For the dashboard. Nothing for people who never claimed a page. */
export function ClaimStatusCard() {
  const { data } = useLoaded<Claim | null>("/api/artist-claims?mine=true");
  if (!data) return null;
  const { status, keeps, artist: { name, slug } } = data;
  return (
    <div className="flex flex-wrap items-center justify-between gap-3 bg-surface border border-border rounded-xl p-4 mb-8 text-sm text-foreground">
      <p className="min-w-0 break-words">
        {keeps ? `You keep the page of ${name}.` : status === "PENDING" ? `Staff are checking your claim for ${name}.` : `Your claim for ${name} is closed.`}
      </p>
      {keeps ? <Link href="/my-page" className="px-4 py-2 bg-primary text-white rounded-xl hover:bg-primary-hover transition-colors">Edit your artist page</Link>
        : <Link href={`/artists/${slug}/claim`} className="text-primary underline">See your claim</Link>}
    </div>
  );
}
