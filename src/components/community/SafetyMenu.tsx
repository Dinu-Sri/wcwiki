"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

const REASONS = [
  { value: "inappropriate", label: "Inappropriate" },
  { value: "harassment", label: "Harassment" },
  { value: "hate", label: "Hate or abuse" },
  { value: "sexual", label: "Sexual content" },
  { value: "child-safety", label: "Child safety" },
  { value: "copyright", label: "Copyright" },
  { value: "spam", label: "Spam" },
  { value: "not-watercolor", label: "Not watercolor" },
];

export function SafetyMenu({
  username,
  youBlocked = false,
  isSelf = false,
}: {
  username: string | null;
  youBlocked?: boolean;
  isSelf?: boolean;
}) {
  const router = useRouter();
  const [blocked, setBlocked] = useState(youBlocked);
  const [busy, setBusy] = useState(false);
  if (!username || isSelf) return null;

  async function report(reason: string) {
    setBusy(true);
    await fetch(`/api/v1/app/members/${encodeURIComponent(username!)}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
    setBusy(false);
    alert("Thanks. Community staff will review this member.");
  }

  async function toggleBlock() {
    setBusy(true);
    const res = await fetch(`/api/v1/app/members/${encodeURIComponent(username!)}/block`, {
      method: blocked ? "DELETE" : "POST",
    });
    if (res.status === 401) {
      router.push(`/auth/login?callbackUrl=/members/${username}`);
      return;
    }
    if (res.ok) setBlocked(!blocked);
    setBusy(false);
    if (!blocked) router.refresh();
  }

  return (
    <div className="flex flex-wrap gap-2">
      <button
        type="button"
        disabled={busy}
        onClick={toggleBlock}
        className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-primary/40 disabled:opacity-50"
      >
        {blocked ? "Unblock" : "Block"}
      </button>
      <select
        className="rounded-full border border-border bg-card px-3 py-2 text-sm text-muted"
        defaultValue=""
        disabled={busy}
        onChange={(event) => {
          if (event.target.value) {
            report(event.target.value);
            event.target.value = "";
          }
        }}
      >
        <option value="">Report member…</option>
        {REASONS.map((reason) => (
          <option key={reason.value} value={reason.value}>
            {reason.label}
          </option>
        ))}
      </select>
    </div>
  );
}
