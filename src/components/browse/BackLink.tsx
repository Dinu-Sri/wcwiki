"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { askReturn, readTrail, type Trail } from "./trail";

/** Leads back to the list the visitor came from, with its filters and their place in it. Nothing for other visitors. */
export function BackLink({ className = "" }: { className?: string }) {
  const [trail, setTrail] = useState<Trail | null>(null);
  useEffect(() => setTrail(readTrail()), []);
  if (!trail) return null;
  return (
    <Link href={trail.url} scroll={false} onClick={() => askReturn(trail.url)}
      className={`inline-flex items-center gap-1.5 min-h-11 text-sm font-medium text-primary hover:underline ${className}`}>
      <span aria-hidden="true">‹</span>Back to {trail.label}
    </Link>
  );
}
