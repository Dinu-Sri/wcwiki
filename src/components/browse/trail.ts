"use client";

import { useCallback, useEffect, useRef } from "react";
import { withQuery } from "@/lib/browse";

/** The last list this visitor used in this tab, so that the pages behind it can lead back. */
export type Trail = { url: string; label: string; top: number };
const LIST = "wcwiki:list";
const RETURN = "wcwiki:return";

let checked = false;
/** Someone who has just come from another site did not come from a list, whatever this tab remembers. */
function forgetAfterOutsideVisit() {
  if (checked) return;
  checked = true;
  const entry = performance.getEntriesByType("navigation")[0] as PerformanceNavigationTiming | undefined;
  if (entry?.type === "navigate" && !document.referrer.startsWith(location.origin)) {
    sessionStorage.removeItem(LIST);
    sessionStorage.removeItem(RETURN);
  }
}

export function readTrail(): Trail | null {
  try {
    forgetAfterOutsideVisit();
    const trail = JSON.parse(sessionStorage.getItem(LIST) ?? "null") as Trail | null;
    return trail && trail.url.split("?")[0] !== location.pathname ? trail : null;
  } catch {
    return null; // Storage is off. The path at the top of the page still leads back.
  }
}
const save = (trail: Trail) => {
  try {
    sessionStorage.setItem(LIST, JSON.stringify(trail));
  } catch {}
};
export const askReturn = (url: string) => {
  try {
    sessionStorage.setItem(RETURN, url);
  } catch {}
};

const here = () => location.pathname + withQuery(location.search, { view: null });

/** Remembers this list under a name, and puts a returning visitor back where they were. */
export function useTrail(label: string, ready = true): { onClickCapture: () => void } {
  const place = useRef(label);
  useEffect(() => {
    place.current = label;
    try {
      forgetAfterOutsideVisit();
      const url = here();
      const before = JSON.parse(sessionStorage.getItem(LIST) ?? "null") as Trail | null;
      const top = before?.url === url ? before.top : 0;
      save({ url, label, top });
      if (!ready || sessionStorage.getItem(RETURN) !== url) return;
      sessionStorage.removeItem(RETURN);
      requestAnimationFrame(() => window.scrollTo({ top, behavior: "instant" }));
    } catch {}
  }, [label, ready]);
  const onClickCapture = useCallback(() => save({ url: here(), label: place.current, top: window.scrollY }), []);
  return { onClickCapture };
}
