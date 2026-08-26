"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

type Props = {
  username: string | null;
  initialYouFollow?: boolean;
  isSelf?: boolean;
  signedIn: boolean;
  callbackUrl?: string;
  compact?: boolean;
};

export function FollowButton({
  username,
  initialYouFollow = false,
  isSelf = false,
  signedIn,
  callbackUrl,
  compact = false,
}: Props) {
  const router = useRouter();
  const [following, setFollowing] = useState(initialYouFollow);
  const [busy, setBusy] = useState(false);

  if (!username || isSelf) return null;
  const handle = username;

  async function toggle() {
    if (!signedIn) {
      router.push(
        `/auth/login?callbackUrl=${encodeURIComponent(callbackUrl || `/members/${handle}`)}`
      );
      return;
    }
    if (busy) return;
    setBusy(true);
    try {
      const res = await fetch(`/api/v1/app/members/${encodeURIComponent(handle)}/follow`, {
        method: following ? "DELETE" : "POST",
      });
      const json = await res.json();
      if (res.ok) {
        setFollowing(Boolean(json.data?.youFollow));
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
      className={
        compact
          ? `rounded-full px-3 py-1 text-xs font-medium disabled:opacity-50 ${
              following
                ? "border border-border bg-card text-foreground hover:bg-accent"
                : "bg-primary text-white hover:bg-primary/90"
            }`
          : `rounded-full px-4 py-2 text-sm font-medium disabled:opacity-50 ${
              following
                ? "border border-border bg-card text-foreground hover:bg-accent"
                : "bg-primary text-white hover:bg-primary/90"
            }`
      }
    >
      {following ? "Following" : "Follow"}
    </button>
  );
}
