"use client";

import type { ClaimProof, ClaimStatus } from "@prisma/client";
import { useRouter } from "next/navigation";
import { type FormEvent, useId, useState } from "react";
import type { ClaimOption } from "@/lib/profiles/claims";
import styles from "./artist-profile.module.css";

type Claim = { status: ClaimStatus; proof: ClaimProof | null; code: string | null; reviewNote: string | null };

const PROOFS: Record<ClaimProof, string> = {
  WEBSITE_CODE: "Put a code on my website",
  ACCOUNT_MESSAGE: "Message wcWIKI from my Instagram or Facebook",
  WEBSITE_EMAIL: "Email from my website\u2019s address",
  REPRESENTATIVE: "I represent the artist (gallery or family)",
};

function Instructions({ proof, code, options }: { proof: ClaimProof; code: string; options: ClaimOption[] }) {
  if (proof === "REPRESENTATIVE") {
    return <p className={styles.small}>We contact the artist through their known website or accounts to confirm that you may do this.</p>;
  }
  const sendTo = options.find((option) => option.proof === proof)?.sendTo ?? [];
  return (
    <div className={styles.field}>
      <p className={styles.label}>Your code</p>
      <p className={styles.code}>{code}</p>
      {proof === "WEBSITE_CODE" ? <p className={styles.small}>Paste it anywhere on your site, on a page everyone can open. You can remove it once we confirm.</p> : (
        <p className={styles.small}>
          Send this code {proof === "ACCOUNT_MESSAGE" ? "from your artist account to " : "from an address at your own website to "}
          {sendTo.map(({ label, href }, index) => <span key={href}>{index ? " or " : ""}<a href={href}>{label}</a></span>)}.
        </p>
      )}
    </div>
  );
}

export function ClaimForm({ artistId, code, options, claim }: { artistId: string; code: string; options: ClaimOption[]; claim: Claim | null }) {
  const id = useId();
  const router = useRouter();
  const [proof, setProof] = useState<ClaimProof>("WEBSITE_CODE");
  const [error, setError] = useState<string | null>(null);
  const [sending, setSending] = useState(false);

  if (claim?.status === "PENDING") {
    return (
      <div role="status" className={styles.field}>
        <h2 className={styles.subheading}>We have your claim</h2>
        <p>Staff check it by hand. The answer appears here and in your wcWIKI notifications.</p>
        {claim.proof ? <Instructions proof={claim.proof} code={claim.code ?? code} options={options} /> : null}
      </div>
    );
  }

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const { confirmed, ...fields } = Object.fromEntries(new FormData(event.currentTarget));
    setSending(true);
    const response = await fetch("/api/artist-claims", {
      method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fields, artistId, confirmed: confirmed === "yes" }),
    }).catch(() => null);
    const answer = await response?.json().catch(() => null);
    setSending(false);
    setError(response?.ok ? null : answer?.error ?? "This could not be sent. Check your connection and try again.");
    if (response?.ok) router.refresh();
  }

  return (
    <form onSubmit={send} className={`${styles.form} ${styles.claimForm}`}>
      {claim?.status === "REJECTED" ? (
        <div role="status" className={styles.field}>
          <p className={styles.label}>We could not confirm your last claim</p>
          {claim.reviewNote ? <p>{claim.reviewNote}</p> : null}
          <p>You can send a new one below.</p>
        </div>
      ) : null}
      <fieldset className={styles.choices}>
        <legend className={styles.label}>How would you like to prove it is you?</legend>
        {options.map((option) => (
          <label key={option.proof}>
            <input type="radio" name="proof" value={option.proof} checked={proof === option.proof} onChange={() => setProof(option.proof)} />
            {PROOFS[option.proof]}
          </label>
        ))}
      </fieldset>
      <div className={styles.field}>
        <label htmlFor={`${id}-url`}>{proof === "REPRESENTATIVE" ? "Your own website or profile" : "Your official website or profile"}</label>
        <p id={`${id}-url-hint`} className={styles.small}>
          {proof === "REPRESENTATIVE" ? "The site of your gallery, or a page that shows who you are." : "We compare it with the links already on the page."}
        </p>
        <input id={`${id}-url`} name="proofUrl" type="url" required maxLength={1000} placeholder="https://" aria-describedby={`${id}-url-hint`} />
      </div>
      <Instructions proof={proof} code={code} options={options} />
      {proof === "REPRESENTATIVE" ? (
        <div className={styles.field}>
          <label htmlFor={`${id}-message`}>Who are you, and how do you represent the artist?</label>
          <textarea id={`${id}-message`} name="message" rows={3} required minLength={20} maxLength={2000} />
        </div>
      ) : null}
      <div className={styles.field}>
        <label htmlFor={`${id}-correction`}>Anything on the page we should correct?</label>
        <p id={`${id}-correction-hint`} className={styles.small}>Optional. You can also tell us later.</p>
        <textarea id={`${id}-correction`} name="correction" rows={4} maxLength={2000} aria-describedby={`${id}-correction-hint`} />
      </div>
      <label className={styles.confirm}>
        <input type="checkbox" name="confirmed" value="yes" required />
        I am this artist, or I have their permission to manage this page.
      </label>
      <p className={styles.small}>Only wcWIKI staff see your claim and your account email.</p>
      {error ? <p role="alert" className={styles.error}>{error}</p> : null}
      <button type="submit" disabled={sending} className={styles.submit}>{sending ? "Sending\u2026" : "Send claim"}</button>
    </form>
  );
}
