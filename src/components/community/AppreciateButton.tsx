"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  slug: string;
  initialAppreciated: boolean;
  initialCount: number;
  signedIn: boolean;
  callbackUrl?: string;
};

export function AppreciateButton({
  slug,
  initialAppreciated,
  initialCount,
  signedIn,
  callbackUrl,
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
      className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-medium disabled:opacity-50 ${
        appreciated
          ? "bg-warm text-white"
          : "border border-border bg-card text-foreground hover:border-warm/40"
      }`}
    >
      <span aria-hidden>{appreciated ? "♥" : "♡"}</span>
      Vote{count ? ` · ${count}` : ""}
    </button>
  );
}
