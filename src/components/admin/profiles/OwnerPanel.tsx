"use client";

import type { ClaimProof } from "@prisma/client";
import { useState } from "react";
import { type ArtistChange, ChangesList } from "@/components/my-page/ChangesList";
import { formatDate } from "@/lib/profiles/wording";
import { ActionButton } from "./ActionButton";
import { PROOF_NAMES } from "./ClaimsPanel";
import { ErrorText, FieldsForm, quietButtonClass } from "./FieldsForm";
import { useLoaded } from "./useLoaded";

type Owner = {
  name: string | null; email: string; claimId: string | null; proof: ClaimProof | null; since: string | null;
  paintings: { id: string; title: string; url: string }[]; changes: ArtistChange[];
};

/** The verified artist of this page. Shown only when there is one. */
export function OwnerPanel({ profileId }: { profileId: string }) {
  const { data: owner, error, change } = useLoaded<Owner | null>(`/api/admin/profiles/${profileId}/owner`);
  const [ending, setEnding] = useState(false);
  if (!owner) return <ErrorText>{error}</ErrorText>;
  const base = `/api/admin/profiles/${profileId}`;
  return (
    <section className="p-4 bg-card border border-border rounded-lg space-y-4 text-sm text-foreground">
      <div className="space-y-1">
        <h2 className="font-semibold text-base">Kept by {owner.name ?? owner.email}</h2>
        <p className="text-muted">
          {[owner.email, owner.since && `since ${formatDate(owner.since.slice(0, 10))}`, owner.proof && `proof: ${PROOF_NAMES[owner.proof]}`].filter(Boolean).join(", ")}
        </p>
        <p>Their statement, links, workshops, contact and paintings go live without review. Everything else is yours.</p>
      </div>
      {owner.paintings.length ? (
        <div className="space-y-2">
          <h3 className="font-medium">Their paintings</h3>
          <ul className="flex flex-wrap gap-4">
            {owner.paintings.map(({ id, title, url }) => (
              <li key={id} className="w-32 space-y-1">
                {/* eslint-disable-next-line @next/next/no-img-element */}
                <img src={url} alt={title} className="w-full h-auto" loading="lazy" />
                <p className="break-words">{title}</p>
                <ActionButton confirm="Delete this painting for good?" action={() => change("DELETE", `${base}/images/${id}`)}>Remove</ActionButton>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
      <div className="space-y-2">
        <h3 className="font-medium">Their recent changes</h3>
        <ChangesList changes={owner.changes} onUndo={(changeId) => change("POST", `${base}/undo`, { changeId })} />
      </div>
      {ending ? (
        <FieldsForm submitLabel="End it" onCancel={() => setEnding(false)} onSubmit={(values) => change("DELETE", `/api/artist-claims/${owner.claimId}`, values)}
          fields={[{ name: "reason", label: "Reason", type: "longText", required: true, hint: "The person will read it. What they added disappears from the page at once, and their paintings are deleted after 30 days. Remove a painting above first if it must go now." }]} />
      ) : owner.claimId ? <button type="button" onClick={() => setEnding(true)} className={quietButtonClass}>End verification</button> : null}
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
