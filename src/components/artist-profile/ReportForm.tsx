"use client";

import { type FormEvent, useId, useRef, useState } from "react";
import styles from "./artist-profile.module.css";

/** A link that opens a short form. With an image it asks for removal, otherwise it reports a mistake. */
export function ReportForm({ slug, image }: { slug: string; image?: { id: string; title: string } }) {
  const id = useId();
  const dialog = useRef<HTMLDialogElement>(null);
  const [state, setState] = useState<"writing" | "sending" | "sent">("writing");
  const [error, setError] = useState<string | null>(null);
  const title = image ? `Ask us to remove "${image.title}"` : "Report a mistake";

  async function send(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setState("sending");
    const response = await fetch("/api/profile-reports", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...fields, slug, kind: image ? "REMOVE_IMAGE" : "MISTAKE", imageId: image?.id }),
    }).catch(() => null);
    const answer = await response?.json().catch(() => null);
    setState(response?.ok ? "sent" : "writing");
    setError(response?.ok ? null : answer?.error ?? "This could not be sent. Check your connection and try again.");
  }

  return (
    <>
      <button type="button" className={styles.textButton} onClick={() => dialog.current?.showModal()}
        aria-label={image ? title : undefined}>
        {image ? "Ask us to remove this image" : "Report a mistake"}
      </button>
      <dialog ref={dialog} className={styles.dialog} aria-labelledby={`${id}-title`}>
        <div className={styles.reportBody}>
          <h2 id={`${id}-title`} className={styles.subheading}>{title}</h2>
          {state === "sent" ? (
            <p role="status">
              Thank you. {image ? "Our staff will decide about this image and answer you by email." : "Our staff will check it."}
            </p>
          ) : (
            <form onSubmit={send} className={styles.form}>
              {image ? <p>We hide the image as soon as you send this, unless our staff have already answered a request about it.</p> : null}
              <label htmlFor={`${id}-message`}>{image ? "Why should we remove it?" : "What is wrong, and how do you know?"}</label>
              <textarea id={`${id}-message`} name="message" rows={4} required minLength={10} maxLength={2000} />
              <label htmlFor={`${id}-name`}>Your name (optional)</label>
              <input id={`${id}-name`} name="name" maxLength={200} autoComplete="name" />
              <label htmlFor={`${id}-email`}>Your email{image ? "" : " (optional)"}</label>
              <input id={`${id}-email`} name="email" type="email" maxLength={200} required={!!image} autoComplete="email" />
              <p className={styles.small}>Only wcWIKI staff see your name and email. We use them to answer you.</p>
              {error ? <p role="alert" className={styles.error}>{error}</p> : null}
              <button type="submit" disabled={state === "sending"} className={styles.submit}>{state === "sending" ? "Sending…" : "Send"}</button>
            </form>
          )}
          <button type="button" className={styles.button} onClick={() => dialog.current?.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
