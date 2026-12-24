"use client";

import Link from "next/link";
import { type FormEvent, type ReactNode, useCallback, useEffect, useId, useRef, useState } from "react";
import { buttonClass, ErrorText, inputClass } from "@/components/admin/profiles/FieldsForm";
import { sendTo } from "@/components/admin/profiles/send";
import { useLoaded } from "@/components/admin/profiles/useLoaded";
import { ARTIST_PLATFORMS, type ArtistPart, MAX_STATEMENT } from "@/lib/profiles/artist-part";
import type { PublishedFact } from "@/lib/profiles/published";
import { type ArtistChange, ChangesList } from "./ChangesList";
import { FactsList, type Request } from "./FactsList";
import { type Painting, PaintingsForm } from "./PaintingsForm";
import { WorkshopsForm } from "./WorkshopsForm";

type MyPage = {
  name: string; slug: string; part: ArtistPart; paintings: Painting[]; facts: PublishedFact[]; requests: Request[]; changes: ArtistChange[];
};

const ADDRESS = "/api/my-page";
const PLATFORM_NAMES: Record<string, string> = {
  website: "Website", instagram: "Instagram", facebook: "Facebook", youtube: "YouTube", x: "X", pinterest: "Pinterest", behance: "Behance",
};

/** What the server stores: without empty rows, and with nothing for an empty box. */
const tidy = (part: ArtistPart): ArtistPart => ({
  statement: part.statement.trim(),
  links: part.links.filter((link) => link.url.trim()),
  workshops: part.workshops.map((item) => ({ ...item, ends: item.ends || null, url: item.url || null })),
  contact: part.contact?.value.trim() ? part.contact : null,
});
const same = (a: ArtistPart, b: ArtistPart) => JSON.stringify(tidy(a)) === JSON.stringify(tidy(b));

const Section = ({ title, hint, children }: { title: string; hint: string; children: ReactNode }) => (
  <section className="p-4 sm:p-6 bg-card border border-border rounded-lg space-y-4">
    <div><h2 className="text-lg font-semibold text-foreground">{title}</h2><p className="text-sm text-muted">{hint}</p></div>
    {children}
  </section>
);

function PartFields({ part, onChange }: { part: ArtistPart; onChange: (part: ArtistPart) => void }) {
  const id = useId();
  const label = "text-sm font-medium text-foreground";
  // Keep the order of the list, so that adding a link and removing it again is no change.
  const setLink = (platform: string, url: string) => {
    const urls = new Map([...part.links.map((link) => [link.platform, link.url] as const), [platform, url] as const]);
    onChange({ ...part, links: ARTIST_PLATFORMS.filter((item) => urls.get(item)).map((item) => ({ platform: item, url: urls.get(item)! })) });
  };
  return (
    <div className="space-y-6">
      <div>
        <label htmlFor={`${id}-statement`} className={label}>Statement</label>
        <p id={`${id}-statement-hint`} className="text-sm text-muted">Your own words, shown above the biography. Why do you paint in watercolour?</p>
        <textarea id={`${id}-statement`} aria-describedby={`${id}-statement-hint`} rows={5} maxLength={MAX_STATEMENT} className={inputClass}
          value={part.statement} onChange={(event) => onChange({ ...part, statement: event.target.value })} />
        <p className="text-xs text-muted">{part.statement.length} of {MAX_STATEMENT} characters</p>
      </div>
      <fieldset className="space-y-3">
        <legend className={label}>Your links</legend>
        <p className="text-sm text-muted">Leave a box empty to keep the link our staff found, if there is one.</p>
        <div className="grid gap-3 sm:grid-cols-2">
          {ARTIST_PLATFORMS.map((platform) => (
            <div key={platform} className="min-w-0">
              <label htmlFor={`${id}-${platform}`} className="text-sm text-foreground">{PLATFORM_NAMES[platform]}</label>
              <input id={`${id}-${platform}`} type="url" placeholder="https://" className={inputClass}
                value={part.links.find((link) => link.platform === platform)?.url ?? ""} onChange={(event) => setLink(platform, event.target.value)} />
            </div>
          ))}
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className={label}>How people can contact you</legend>
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label htmlFor={`${id}-kind`} className="text-sm text-foreground">Contact through</label>
            <select id={`${id}-kind`} className={inputClass} value={part.contact?.kind ?? ""}
              onChange={(event) => onChange({ ...part, contact: event.target.value ? { kind: event.target.value as "page" | "email", value: "" } : null })}>
              <option value="">No contact button</option>
              <option value="page">A page on my website</option>
              <option value="email">An email address</option>
            </select>
          </div>
          {part.contact ? (
            <div>
              <label htmlFor={`${id}-contact`} className="text-sm text-foreground">{part.contact.kind === "email" ? "Email address" : "Address of the page"}</label>
              <input id={`${id}-contact`} type={part.contact.kind === "email" ? "email" : "url"} required className={inputClass}
                aria-describedby={part.contact.kind === "email" ? `${id}-warning` : undefined}
                value={part.contact.value} onChange={(event) => onChange({ ...part, contact: { ...part.contact!, value: event.target.value } })} />
              {part.contact.kind === "email" ? <p id={`${id}-warning`} className="text-sm text-amber-800 dark:text-amber-300">Anyone can see this address.</p> : null}
            </div>
          ) : null}
        </div>
      </fieldset>
      <fieldset className="space-y-3">
        <legend className={label}>Workshops</legend>
        <p className="text-sm text-muted">Visitors see each one until it is over.</p>
        <WorkshopsForm workshops={part.workshops} onChange={(workshops) => onChange({ ...part, workshops })} />
      </fieldset>
    </div>
  );
}

export function MyPageEditor() {
  const { data, error, load, change } = useLoaded<MyPage>(ADDRESS);
  /** The text this person started from. The server refuses to save over a newer one. */
  const [start, setStart] = useState<ArtistPart | null>(null);
  const [draft, setDraft] = useState<ArtistPart | null>(null);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [problem, setProblem] = useState<string | null>(null);
  const unsaved = !!start && !!draft && !same(start, draft);

  /** Continue from what the server has. Words typed since "seen" stay in the boxes as unsaved. */
  const open = useCallback((part: ArtistPart, seen: ArtistPart | null) => {
    setStart(part);
    setDraft((now) => (now === seen ? part : now));
  }, []);
  const opened = useRef(false);
  useEffect(() => {
    if (!data || opened.current) return;
    opened.current = true;
    open(data.part, null);
  }, [data, open]);

  useEffect(() => {
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    // Links inside the site do not reload the page, so the browser gives no warning for them.
    const ask = (event: MouseEvent) => {
      const link = event.target instanceof Element ? event.target.closest("a[href]") : null;
      if (!link || link.getAttribute("target") === "_blank" || event.ctrlKey || event.metaKey || event.shiftKey) return;
      if (window.confirm("You have unsaved changes. Leave without saving them?")) return;
      event.preventDefault();
      event.stopPropagation();
    };
    window.addEventListener("beforeunload", warn);
    document.addEventListener("click", ask, true);
    return () => {
      window.removeEventListener("beforeunload", warn);
      document.removeEventListener("click", ask, true);
    };
  }, [unsaved]);

  async function save(event: FormEvent) {
    event.preventDefault();
    if (!draft) return;
    setSaving(true);
    const result = await sendTo("PATCH", ADDRESS, { part: tidy(draft), before: start });
    if (!result.error) open(result.data as ArtistPart, draft);
    setSaving(false);
    setProblem(result.error);
    setSaved(!result.error);
    if (!result.error) await load(); // the list of changes
  }
  async function undo(changeId: string) {
    const result = await sendTo("POST", `${ADDRESS}/undo`, { changeId });
    const page = await load();
    if (page && !result.error) open(page.part, draft);
    return result.error;
  }

  if (!data || !draft) return error ? <ErrorText>{error}</ErrorText> : <p className="text-muted">Loading…</p>;
  return (
    <div className="space-y-6">
      <header className="space-y-2">
        <h1 className="text-2xl font-bold text-foreground">Your page: {data.name}</h1>
        <p className="text-muted">
          What you change in the first two boxes appears on your page at once. Our staff check facts such as awards and dates before they change, so
          that readers can trust them.
        </p>
        <p><Link href={`/artists/${data.slug}`} className="text-primary underline">See your page</Link></p>
      </header>

      <Section title="Your words, links and workshops" hint="Visitors see these as soon as you save.">
        <form onSubmit={save} className="space-y-6">
          <PartFields part={draft} onChange={(part) => { setDraft(part); setSaved(false); }} />
          <div className="space-y-2">
            <ErrorText>{problem}</ErrorText>
            <div className="flex flex-wrap items-center gap-3">
              <button type="submit" disabled={saving || !unsaved} className={buttonClass}>{saving ? "Saving…" : "Save changes"}</button>
              <p role="status" className="text-sm text-muted">{unsaved ? "You have unsaved changes" : saved ? "Saved. Visitors can see it now." : ""}</p>
            </div>
          </div>
        </form>
      </Section>

      <Section title="Your paintings" hint="They appear first on your page, in this order. Each one is saved as soon as you add it.">
        <PaintingsForm paintings={data.paintings} change={change} />
      </Section>

      <Section title="Facts about you" hint="Our staff wrote these from the sources on your page. Tell us what is wrong or missing. We aim to answer within 7 days.">
        <FactsList facts={data.facts} requests={data.requests} change={change} />
      </Section>

      <Section title="Your recent changes" hint="Undo puts back what was there before. Removed paintings are kept for 30 days.">
        <ChangesList changes={data.changes} onUndo={undo} disabled={unsaved ? "Save your changes above before you undo an earlier one." : null} />
      </Section>
    </div>
  );
}
