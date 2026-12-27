"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { askReturn, readTrail, type Trail } from "@/components/browse/trail";
import { usePathname } from "@/i18n/routing";
import { above, isPrivate } from "./sections";

/**
 * Leads back to the list the visitor came from, with its filters and their place in it.
 * Without such a list it leads one level up. Wide screens have room for it beside the header's content.
 */
export function HeaderBack({ className = "xl:absolute xl:right-full xl:-mr-3" }: { className?: string }) {
  const pathname = usePathname();
  const [trail, setTrail] = useState<Trail | null>(null);
  useEffect(() => setTrail(readTrail()), [pathname]);
  if (pathname === "/") return null;
  const parent = above(pathname);
  const back = (isPrivate(pathname) && parent) || trail || parent;
  if (!back) return null;
  const name = `Back to ${back.label}`;
  return (
    <Link href={back.url} title={name} aria-label={name} {...("top" in back ? { scroll: false, onClick: () => askReturn(back.url) } : {})}
      className={`shrink-0 inline-flex items-center gap-1 min-w-9 h-11 justify-center rounded-lg text-sm font-medium text-primary hover:bg-accent focus-visible:outline-3 focus-visible:outline-primary ${className}`}>
      <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 19l-7-7 7-7" />
      </svg>
      <span className="hidden min-[1600px]:block max-w-44 truncate pr-2">{back.label}</span>
    </Link>
  );
}
