"use client";

import type { ClaimProof, ClaimStatus } from "@prisma/client";
import Link from "next/link";
import { useState } from "react";
import { AnswerBox } from "./AnswerBox";
import { ErrorText, quietButtonClass } from "./FieldsForm";
import { useLoaded } from "./useLoaded";

type Claim = {
  id: string; status: ClaimStatus; proof: ClaimProof | null; proofUrl: string | null; code: string | null; message: string | null;
  correction: string | null; reviewNote: string | null; reviewedAt: string | null; createdAt: string; known: string[]; matches: boolean; others: number;
  user: { name: string | null; email: string; createdAt: string; suspended: boolean };
  artist: { name: string; slug: string; profileId: string | null; live: boolean; owned: boolean };
};

export const PROOF_NAMES: Record<ClaimProof, string> = {
  WEBSITE_CODE: "a code on their website", ACCOUNT_MESSAGE: "a message from their account", WEBSITE_EMAIL: "an email from their website's address",
  REPRESENTATIVE: "a representative of the artist",
};
const HOW_TO_CHECK: Record<ClaimProof, string> = {
  WEBSITE_CODE: "Open the website yourself and look for the code. Check that the site really belongs to the artist.",
  ACCOUNT_MESSAGE: "Look for the code in wcWIKI's messages. It must come from the account that the artist is known by.",
  WEBSITE_EMAIL: "Look for the code in wcWIKI's mailbox. The sender's address must be at the artist's known website.",
  REPRESENTATIVE: "Contact the artist through a website or account we already know, and ask if this person may keep the page.",
};
const day = (date: string) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });
const Outside = ({ url }: { url: string }) => <a href={url} target="_blank" rel="noopener noreferrer nofollow" className="text-primary underline break-all">{url}</a>;

const ArtistName = ({ artist }: { artist: Claim["artist"] }) => (
  <Link href={artist.profileId ? `/admin/profiles/${artist.profileId}` : `/artists/${artist.slug}`} className="text-primary underline">{artist.name}</Link>
);

function OpenClaim({ claim, onAnswer }: { claim: Claim; onAnswer: (accepted: boolean, text: string) => Promise<string | null> }) {
  const { artist, user, proof, proofUrl, code, known } = claim;
  const warnings = [
    proofUrl && !claim.matches && "This address is not among the links we know for the artist. Check it with care.",
    claim.others > 0 && `${claim.others} other ${claim.others === 1 ? "person claims" : "people claim"} this page.`,
    user.suspended && "This account is suspended.",
    !artist.live && "Publish this artist's profile before you approve.",
    artist.owned && "Somebody already keeps this page.",
  ].filter(Boolean);
  return (
    <li className="p-4 bg-card border border-border rounded-lg space-y-3 text-sm text-foreground">
      <p><strong className="font-medium">{user.name ?? "No name"}</strong> claims <ArtistName artist={artist} /></p>
      <p className="text-muted break-words">{user.email}, member since {day(user.createdAt)}. Sent {day(claim.createdAt)}.</p>
      {warnings.length ? <ul className="space-y-1 text-amber-800 dark:text-amber-300 font-medium">{warnings.map((warning) => <li key={String(warning)}>{warning}</li>)}</ul> : null}
      <dl className="grid gap-x-4 gap-y-2 sm:grid-cols-[10rem_minmax(0,1fr)]">
        <dt className="text-muted">Proof</dt><dd>{proof ? PROOF_NAMES[proof] : "None. This came through the earlier form, so ask for a new claim."}</dd>
        {proofUrl ? <><dt className="text-muted">Their address</dt><dd><Outside url={proofUrl} /></dd></> : null}
        {code && proof !== "REPRESENTATIVE" ? <><dt className="text-muted">Code to look for</dt><dd><code className="select-all">{code}</code></dd></> : null}
        <dt className="text-muted">Links we know</dt>
        <dd>{known.length ? <ul>{known.map((url) => <li key={url}><Outside url={url} /></li>)}</ul> : "None yet"}</dd>
        {claim.message ? <><dt className="text-muted">Their message</dt><dd className="whitespace-pre-line break-words">{claim.message}</dd></> : null}
        {claim.correction ? <><dt className="text-muted">Asks to correct</dt><dd className="whitespace-pre-line break-words">{claim.correction}</dd></> : null}
      </dl>
      {proof ? <p>{HOW_TO_CHECK[proof]}</p> : null}
      <AnswerBox label="Reason, if you decline. The person will read it." accept="Approve claim" decline="Decline claim" onAnswer={onAnswer} />
    </li>
  );
}

function AnsweredClaims() {
  const { data, error } = useLoaded<Claim[]>("/api/artist-claims?answered=true");
  if (!data) return error ? <ErrorText>{error}</ErrorText> : <p className="text-sm text-muted">Loading…</p>;
  if (!data.length) return <p className="text-sm text-muted">No claims have been answered yet.</p>;
  return (
    <ul className="space-y-2 text-sm text-foreground">
      {data.map((claim) => (
        <li key={claim.id} className="border-t border-border pt-2 break-words">
          {claim.user.name ?? claim.user.email} for <ArtistName artist={claim.artist} />: {claim.status === "APPROVED" ? "approved" : "declined or ended"}
          {claim.reviewedAt ? ` on ${day(claim.reviewedAt)}` : ""}.{claim.reviewNote ? <span className="text-muted"> {claim.reviewNote}</span> : null}
        </li>
      ))}
    </ul>
  );
}

/** Artists who say a page is about them. */
export function ClaimsPanel() {
  const { data, error, change } = useLoaded<Claim[]>("/api/artist-claims");
  const [answered, setAnswered] = useState(false);
  const claims = data ?? [];
  return (
    <section className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-semibold text-foreground">Claims from artists ({claims.length})</h2>
        <button type="button" aria-expanded={answered} onClick={() => setAnswered(!answered)} className={quietButtonClass}>Answered claims</button>
      </div>
      <ul className="space-y-2">
        {claims.map((claim) => (
          <OpenClaim key={claim.id} claim={claim} onAnswer={(accepted, note) =>
            change("PATCH", `/api/artist-claims/${claim.id}`, accepted ? { action: "approve" } : { action: "decline", note })} />
        ))}
      </ul>
      <ErrorText>{error}</ErrorText>
      {answered ? <AnsweredClaims /> : null}
    </section>
  );
}
