"use client";

import { type ReactNode, useRef, useState } from "react";
import styles from "./artist-profile.module.css";

/** Opens the whole painting in a dialog. The large file loads only when asked for. */
export function EnlargeImage({ url, title, width, height, credit, children }: {
  url: string; title: string; width: number; height: number; credit: string; children: ReactNode;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [opened, setOpened] = useState(false);
  function open() {
    setOpened(true);
    dialog.current?.showModal();
  }
  return (
    <>
      <button type="button" className={styles.enlarge} onClick={open} aria-label={`Enlarge ${title}`}>{children}</button>
      <dialog ref={dialog} className={styles.dialog} aria-label={title}
        onClick={(event) => event.target === event.currentTarget && dialog.current?.close()}>
        <div className={styles.dialogBody}>
          {/* eslint-disable-next-line @next/next/no-img-element */}
          {opened ? <img src={url} alt={title} width={width} height={height} /> : null}
          <div className={styles.dialogFoot}>
            <p>{title}. {credit}</p>
            <button type="button" className={styles.button} onClick={() => dialog.current?.close()}>Close</button>
          </div>
        </div>
      </dialog>
    </>
  );
}
