"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { type AnchorHTMLAttributes, type ReactNode, createContext, useCallback, useContext, useEffect, useRef } from "react";
import { type Picture, withQuery } from "@/lib/browse";
import { PictureViewer } from "./PictureViewer";

const Open = createContext<(id: string) => void>(() => undefined);
const addressOf = (id: string | null) => location.pathname + withQuery(location.search, { view: id }) + location.hash;

/**
 * Everything inside opens in one viewer that moves through these pictures.
 * The open picture is part of the address. Opening adds one step to the history and moving adds none,
 * so Back always closes the viewer.
 */
export function PictureSet({ pictures, label, noun, details, children }: {
  pictures: Picture[]; label: string; noun?: string; details?: (picture: Picture) => ReactNode; children: ReactNode;
}) {
  const asked = useSearchParams()?.get("view") ?? null;
  const view = asked && pictures.some((picture) => picture.id === asked) ? asked : null;
  const last = useRef<string | null>(null);
  const closing = useRef(false);

  const open = useCallback((id: string) => window.history.pushState({ wcViewer: true }, "", addressOf(id)), []);
  const move = useCallback((id: string) => window.history.replaceState(window.history.state?.wcViewer ? { wcViewer: true } : null, "", addressOf(id)), []);
  const close = useCallback(() => {
    if (closing.current) return;
    closing.current = true;
    if (window.history.state?.wcViewer) window.history.back();
    // A shared link opened the viewer, so there is no list behind it in the history.
    else window.history.replaceState(null, "", addressOf(null));
  }, []);

  // After closing, the list is at the picture seen last.
  useEffect(() => {
    if (view) {
      last.current = view;
      closing.current = false;
      return;
    }
    const id = last.current;
    last.current = null;
    if (!id) return;
    const frame = requestAnimationFrame(() => requestAnimationFrame(() => {
      const card = document.querySelector<HTMLElement>(`[data-picture="${CSS.escape(id)}"]`);
      if (!card) return;
      const { top, bottom } = card.getBoundingClientRect();
      if (top < 80 || bottom > window.innerHeight) card.scrollIntoView({ block: "center", behavior: "instant" });
      card.focus({ preventScroll: true });
    }));
    return () => cancelAnimationFrame(frame);
  }, [view]);

  return (
    <Open.Provider value={open}>
      {children}
      {view ? <PictureViewer pictures={pictures} id={view} label={label} noun={noun} details={details} onMove={move} onClose={close} /> : null}
    </Open.Provider>
  );
}

/** A button that opens a picture of the set around it. */
export function OpenPicture({ id, title, className, children }: { id: string; title: string; className?: string; children: ReactNode }) {
  const open = useContext(Open);
  return <button type="button" data-picture={id} className={className} onClick={() => open(id)} aria-label={`Enlarge ${title}`}>{children}</button>;
}

/** A link to the page of a painting. A plain click opens the viewer, and a new tab still gets the page. */
export function PictureLink({ picture, children, ...rest }: { picture: Picture; children: ReactNode } & Omit<AnchorHTMLAttributes<HTMLAnchorElement>, "href">) {
  const open = useContext(Open);
  return (
    <Link {...rest} href={picture.href ?? "#"} prefetch={false} data-picture={picture.id}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        open(picture.id);
      }}>
      {children}
    </Link>
  );
}
