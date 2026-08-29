"use client";

import { useState } from "react";
import { useSession } from "next-auth/react";
import { useRouter } from "next/navigation";

type Props = {
  slug: string;
  initialAppreciated: boolean;
  initialSaved: boolean;
  initialCount: number;
  isOwner?: boolean;
};

export function CommunityActions({
  slug,
  initialAppreciated,
  initialSaved,
  initialCount,
  isOwner = false,
}: Props) {
  const { status } = useSession();
  const router = useRouter();
  const [appreciated, setAppreciated] = useState(initialAppreciated);
  const [saved, setSaved] = useState(initialSaved);
  const [count, setCount] = useState(initialCount);
  const [busy, setBusy] = useState(false);

  function requireAuth() {
    if (status !== "authenticated") {
      router.push(`/auth/login?callbackUrl=/community/${slug}`);
      return false;
    }
    return true;
  }

  async function toggleAppreciate() {
    if (!requireAuth() || busy) return;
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
      }
    } finally {
      setBusy(false);
    }
  }

  async function toggleSave() {
    if (!requireAuth() || busy) return;
    setBusy(true);
    try {
      const res = await fetch(
        `/api/v1/app/community/${encodeURIComponent(slug)}/save`,
        { method: saved ? "DELETE" : "POST" }
      );
      const json = await res.json();
      if (res.ok) setSaved(Boolean(json.data?.saved));
    } finally {
      setBusy(false);
    }
  }

  async function report(reason: string) {
    if (!requireAuth()) return;
    await fetch(`/api/v1/app/community/${encodeURIComponent(slug)}/report`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ reason }),
    });
  }

  return (
    <div className="flex flex-wrap items-center gap-3">
      <button
        type="button"
        onClick={toggleAppreciate}
        disabled={busy}
        className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-primary/40 disabled:opacity-50"
      >
        {appreciated ? "Appreciated" : "Appreciate"}
        {count ? ` · ${count}` : ""}
      </button>
      <button
        type="button"
        onClick={toggleSave}
        disabled={busy}
        className="rounded-full border border-border bg-card px-4 py-2 text-sm font-medium hover:border-primary/40 disabled:opacity-50"
      >
        {saved ? "Saved" : "Save"}
      </button>
      {isOwner ? (
        <button
          type="button"
          onClick={async () => {
            if (!requireAuth() || busy) return;
            if (!window.confirm("Delete this painting? It will leave Community and this reference page.")) {
              return;
            }
            setBusy(true);
            try {
              const res = await fetch(`/api/v1/app/community/${encodeURIComponent(slug)}`, {
                method: "DELETE",
              });
              if (res.ok) router.push("/community");
            } finally {
              setBusy(false);
            }
          }}
          disabled={busy}
          className="rounded-full border border-red-200 bg-card px-4 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:opacity-50"
        >
          Delete painting
        </button>
      ) : null}
      <select
        className="rounded-full border border-border bg-card px-3 py-2 text-sm text-muted"
        defaultValue=""
        onChange={(event) => {
          if (event.target.value) {
            report(event.target.value);
            event.target.value = "";
          }
        }}
      >
        <option value="">Report…</option>
        <option value="not-watercolor">Not watercolor</option>
        <option value="inappropriate">Inappropriate</option>
        <option value="copyright">Copyright</option>
        <option value="spam">Spam</option>
        <option value="harassment">Harassment</option>
        <option value="hate">Hate or abuse</option>
        <option value="sexual">Sexual content</option>
        <option value="child-safety">Child safety</option>
      </select>
    </div>
  );
}
