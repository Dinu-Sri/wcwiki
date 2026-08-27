"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  slug: string;
  initialAppreciated: boolean;
  initialCount: number;
  signedIn: boolean;
  callbackUrl?: string;
  compact?: boolean;
};

export function AppreciateButton({
  slug,
  initialAppreciated,
  initialCount,
  signedIn,
  callbackUrl,
  compact = false,
}: Props) {
  const router = useRouter();
  const [appreciated, setAppreciated] = useState(initialAppreciated);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  async function toggle() {
    if (!signedIn) {
      router.push(
        `/auth/login?callbackUrl=${encodeURIComponent(callbackUrl || `/community/${slug}`)}`
      );
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/v1/app/community/${encodeURIComponent(slug)}/appreciate`,
        { method: appreciated ? "DELETE" : "POST" }
      );
      const json = await res.json();
      if (res.ok) {
        setAppreciated(Boolean(json.data?.appreciated));
        setCount(json.data?.appreciateCount ?? count);
        router.refresh();
      }
    } finally {
      setBusy(false);
    }
  }

  return (
    <button
      type="button"
      onClick={toggle}
      disabled={busy}
      className={`inline-flex items-center gap-1 rounded-full font-medium disabled:opacity-50 ${
        compact ? "px-2 py-0.5 text-[11px]" : "gap-1.5 px-3 py-1.5 text-sm"
      } ${
        appreciated
          ? "bg-warm text-white"
          : "border border-border bg-card text-foreground hover:border-warm/40"
      }`}
    >
      <span aria-hidden>{appreciated ? "♥" : "♡"}</span>
      {compact ? (count ? String(count) : "Vote") : `Vote${count ? ` · ${count}` : ""}`}
    </button>
  );
}
