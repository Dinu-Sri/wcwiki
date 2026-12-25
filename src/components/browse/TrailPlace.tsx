"use client";

import type { ReactNode } from "react";
import { useTrail } from "./trail";

/** Marks a list that has no filters of its own. */
export function TrailPlace({ label, children }: { label: string; children: ReactNode }) {
  return <div {...useTrail(label)}>{children}</div>;
}
