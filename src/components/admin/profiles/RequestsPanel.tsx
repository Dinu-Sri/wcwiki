"use client";

import type { ArtistRequestKind, FactKind } from "@prisma/client";
import Link from "next/link";
import type { FactValue } from "@/lib/profiles/values";
import { FACT_NAMES, factText, formatDate } from "@/lib/profiles/wording";
import { AnswerBox } from "./AnswerBox";
import { ErrorText } from "./FieldsForm";
import { useLoaded } from "./useLoaded";

type Request = {
  id: string; kind: ArtistRequestKind; factKind: FactKind | null; value: FactValue | null; message: string; proofUrl: string | null;
  dueAt: string; late: boolean; profile: { id: string; name: string };
};

/** What verified artists ask staff to add or check. Shown only when something is waiting. */
export function RequestsPanel() {
  const { data, error, change } = useLoaded<Request[]>("/api/admin/artist-requests");
  if (!data?.length) return <ErrorText>{error}</ErrorText>;
  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-foreground">Requests from artists ({data.length})</h2>
      <ul className="space-y-2">
        {data.map(({ id, kind, factKind, value, message, proofUrl, dueAt, late, profile }) => (
          <li key={id} className="p-4 bg-card border border-border rounded-lg space-y-2 text-sm text-foreground">
            <p>
              <strong className="font-medium">{kind === "DISPUTE" ? "This is wrong" : "New fact"}</strong>
              {" on "}<Link href={`/admin/profiles/${profile.id}`} className="text-primary underline">{profile.name}</Link>
            </p>
            {factKind && value ? <p className="break-words">{FACT_NAMES[factKind]}: {factText({ kind: factKind, value })}</p> : null}
            {message ? <p className="whitespace-pre-line break-words">{message}</p> : null}
            {proofUrl ? <p><a href={proofUrl} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline break-all">{proofUrl}</a></p> : null}
            <p className={late ? "text-amber-800 dark:text-amber-300 font-medium" : "text-muted"}>{late ? "Late. " : ""}Answer by {formatDate(dueAt.slice(0, 10))}.</p>
            <p className="text-muted">
              {kind === "DISPUTE"
                ? "Accept puts the fact back to Proposed, so you can check it again. Visitors see the old version until you publish."
                : "Accept adds the fact as Proposed. It still needs sources before you can publish it."}
            </p>
            <AnswerBox label="Your answer. The artist will read it." accept="Accept" decline="Decline"
              onAnswer={(accepted, answer) => change("PATCH", `/api/admin/artist-requests/${id}`, { action: accepted ? "accept" : "decline", answer })} />
          </li>
        ))}
      </ul>
      <ErrorText>{error}</ErrorText>
    </section>
  );
}
