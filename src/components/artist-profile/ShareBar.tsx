"use client";

import { type ReactNode, useEffect, useId, useRef, useState } from "react";
import type { QrCode } from "@/lib/profiles/share";
import styles from "./artist-profile.module.css";

/** Plain links, so no network sees a visitor who does not press one. */
const networks = (url: string, title: string) => {
  const [address, words] = [encodeURIComponent(url), encodeURIComponent(title)];
  return [
    ["WhatsApp", `https://wa.me/?text=${words}%20${address}`],
    ["Facebook", `https://www.facebook.com/sharer/sharer.php?u=${address}`],
    ["Pinterest", `https://www.pinterest.com/pin/create/button/?url=${address}&description=${words}`],
    ["X", `https://twitter.com/intent/tweet?url=${address}&text=${words}`],
    ["LinkedIn", `https://www.linkedin.com/sharing/share-offsite/?url=${address}`],
  ];
};

const Icon = ({ path }: { path: string }) => (
  <svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    <path d={path} />
  </svg>
);

export function ShareBar({ url, title, qr, pdf, preview, children }: {
  url: string; title: string; qr: QrCode; pdf: string; preview?: boolean; children: ReactNode;
}) {
  const id = useId();
  const field = useRef<HTMLInputElement>(null);
  const dialog = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const [message, setMessage] = useState("");
  const [canShare, setCanShare] = useState(false);
  useEffect(() => setCanShare(typeof navigator.share === "function"), []);

  async function copy() {
    // Screen readers say the message again only when it changes.
    setMessage("");
    try {
      await navigator.clipboard.writeText(url);
      setMessage("Link copied.");
    } catch {
      field.current?.select();
      setMessage("Copy the marked link with your keyboard or the menu.");
    }
  }

  return (
    <>
      <div className={styles.bar}>
        <div className={`${styles.wrap} ${styles.barRow}`}>
          {children}
          {preview ? null : (
            <div className={styles.tools}>
              <button type="button" className={styles.button} aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)}>
                <Icon path="M12 15V4M8 8l4-4 4 4M5 13v6h14v-6" />Share
              </button>
              <a href={pdf} download rel="nofollow" className={styles.button}><Icon path="M12 4v11M8 11l4 4 4-4M5 19h14" />Save as PDF</a>
            </div>
          )}
        </div>
      </div>
      <section id={id} aria-label="Share this page" hidden={!open} className={styles.tint}>
        <div className={`${styles.wrap} ${styles.sharePanel}`}>
          <div className={styles.shareLink}>
            <label htmlFor={`${id}-link`}>Link to this page</label>
            <div>
              <input ref={field} id={`${id}-link`} readOnly value={url} onFocus={(event) => event.target.select()} />
              <button type="button" className={styles.submit} onClick={copy}>Copy link</button>
            </div>
            <p role="status" className={styles.small}>{message}</p>
          </div>
          <div className={styles.buttons}>
            {canShare ? (
              <button type="button" className={styles.button} onClick={() => void navigator.share({ title, url }).catch(() => undefined)}>More ways to share</button>
            ) : null}
            {networks(url, title).map(([name, href]) => (
              <a key={name} href={href} target="_blank" rel="noopener noreferrer nofollow" aria-label={`Share on ${name} (opens a new tab)`} className={styles.button}>{name}</a>
            ))}
            <a href={`mailto:?subject=${encodeURIComponent(title)}&body=${encodeURIComponent(url)}`} className={styles.button}>Email</a>
            <button type="button" className={styles.button} onClick={() => dialog.current?.showModal()}>QR code</button>
          </div>
        </div>
      </section>
      <dialog ref={dialog} className={styles.dialog} aria-label="QR code for this page"
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}>
        <div className={styles.reportBody}>
          <svg viewBox={`0 0 ${qr.size} ${qr.size}`} width="260" height="260" role="img" aria-label={`QR code for ${url}`} shapeRendering="crispEdges">
            <rect width={qr.size} height={qr.size} fill="#ffffff" /><path d={qr.path} fill="#000000" />
          </svg>
          <p>Scan this with a phone to open the page.</p>
          <button type="button" className={styles.button} onClick={() => dialog.current?.close()}>Close</button>
        </div>
      </dialog>
    </>
  );
}
