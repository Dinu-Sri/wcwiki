"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { ActionButton } from "./ActionButton";
import { ErrorText } from "./FieldsForm";

type Report = {
  id: string; kind: "MISTAKE" | "REMOVE_IMAGE"; message: string; name: string | null; email: string | null; createdAt: string;
  profile: { id: string; name: string }; image: { id: string; title: string; url: string; hiddenAt: string | null } | null;
};

/** What visitors reported. Shown only when something is waiting. */
export function ReportsPanel() {
  const [reports, setReports] = useState<Report[]>([]);
  const [error, setError] = useState<string | null>(null);
  const load = useCallback(async () => {
    const response = await fetch("/api/admin/profile-reports").catch(() => null);
    const answer = response?.ok ? await response.json().catch(() => null) : null;
    if (answer) setReports(answer.data);
    setError(answer ? null : "The reports could not be loaded. Reload the page.");
  }, []);
  useEffect(() => void load(), [load]);

  const decide = (id: string, action: string) => async () => {
    const response = await fetch(`/api/admin/profile-reports/${id}`, {
      method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ action }),
    }).catch(() => null);
    const answer = await response?.json().catch(() => null);
    if (!response?.ok) return answer?.error ?? "This could not be saved. Try again.";
    await load();
    return null;
  };

  if (!reports.length) return <ErrorText>{error}</ErrorText>;
  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-foreground">Reports from visitors ({reports.length})</h2>
      <ul className="space-y-2">
        {reports.map(({ id, kind, message, name, email, createdAt, profile, image }) => (
          <li key={id} className="p-4 bg-card border border-border rounded-lg space-y-2 text-sm">
            <p className="text-foreground">
              <strong className="font-medium">{kind === "MISTAKE" ? "Mistake" : `Remove ${image ? `"${image.title}"` : "an image that is already gone"}`}</strong>
              {" on "}<Link href={`/admin/profiles/${profile.id}`} className="text-primary underline">{profile.name}</Link>
            </p>
            {image ? (
              <>
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={image.url} alt={image.title} className="w-32 h-auto" />
                <p className="text-muted">{image.hiddenAt ? "Hidden from visitors until you decide." : "Still visible, because staff kept it after an earlier request."}</p>
              </>
            ) : null}
            <p className="text-foreground whitespace-pre-line break-words">{message}</p>
            <p className="text-muted">{[name, email, new Date(createdAt).toLocaleDateString("en-GB")].filter(Boolean).join(", ")}</p>
            <div className="flex flex-wrap gap-2">
              {kind === "MISTAKE" ? <ActionButton action={decide(id, "close")}>Mark as answered</ActionButton> : (
                <>
                  <ActionButton action={decide(id, "keep")}>{image ? "Keep and show it" : "Mark as answered"}</ActionButton>
                  {image ? <ActionButton confirm="Delete this image for good?" action={decide(id, "remove")}>Remove it</ActionButton> : null}
                </>
              )}
            </div>
          </li>
        ))}
      </ul>
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
