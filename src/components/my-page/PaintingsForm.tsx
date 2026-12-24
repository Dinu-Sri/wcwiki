"use client";

import { type FormEvent, useId, useState } from "react";
import { ActionButton } from "@/components/admin/profiles/ActionButton";
import { buttonClass, ErrorText, FieldsForm, type FormField, inputClass, quietButtonClass } from "@/components/admin/profiles/FieldsForm";
import { MAX_ARTIST_PAINTINGS } from "@/lib/profiles/artist-part";
import { COVER_MIN_WIDTH } from "@/lib/profiles/image-rules";

export type Painting = { id: string; url: string; title: string; year: number | null; note: string | null; width: number; cover: boolean };
export type Change = (method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown) => Promise<string | null>;

const FIELDS: FormField[] = [
  { name: "title", label: "Title", type: "text", required: true }, { name: "year", label: "Year", type: "year" },
  { name: "note", label: "Size and medium", type: "text", hint: "Such as 38 x 56 cm, watercolour on paper" },
];

function AddPainting({ change }: { change: Change }) {
  const id = useId();
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  async function add(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setSaving(true);
    const problem = await change("POST", "/api/my-page/paintings", new FormData(form));
    setSaving(false);
    setError(problem);
    if (!problem) form.reset();
  }
  const input = (name: string, label: string, more: object) => (
    <div className="min-w-0">
      <label htmlFor={`${id}-${name}`} className="text-sm font-medium text-foreground">{label}</label>
      <input id={`${id}-${name}`} name={name} className={inputClass} {...more} />
    </div>
  );
  return (
    <form onSubmit={add} className="space-y-3 border-t border-border pt-4">
      <div className="grid gap-3 sm:grid-cols-2">
        {input("file", "Image file", { type: "file", required: true, accept: "image/jpeg,image/png,image/webp,image/gif,image/avif" })}
        {input("title", "Title", { type: "text", required: true, maxLength: 200 })}
        {input("year", "Year", { type: "number" })}
        {input("note", "Size and medium", { type: "text", maxLength: 300, placeholder: "38 x 56 cm, watercolour on paper" })}
      </div>
      <p className="text-sm text-muted">10 MB at most. We store a copy up to 1,920 px on its longest side, which visitors can open.</p>
      <label className="flex items-start gap-2 text-sm text-foreground">
        <input type="checkbox" name="permission" value="yes" required className="mt-1" />
        The artist of this page painted this. wcWIKI may show it on this page, in its link previews and in its PDF.
      </label>
      <ErrorText>{error}</ErrorText>
      <button type="submit" disabled={saving} className={buttonClass}>{saving ? "Adding…" : "Add painting"}</button>
    </form>
  );
}

function PaintingRow({ painting, first, last, change }: { painting: Painting; first: boolean; last: boolean; change: Change }) {
  const [editing, setEditing] = useState(false);
  const { id, title, year, width, cover } = painting;
  const path = `/api/my-page/paintings/${id}`;
  async function save(values: Record<string, unknown>) {
    const problem = await change("PATCH", path, values);
    if (!problem) setEditing(false);
    return problem;
  }
  return (
    <li className="flex flex-wrap gap-4 border-t border-border pt-4">
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={painting.url} alt={title} loading="lazy" className="w-32 h-auto self-start" />
      <div className="min-w-0 flex-1 basis-60 space-y-2 text-sm">
        <p className="font-medium text-foreground break-words">{year ? `${title}, ${year}` : title}{cover ? " (page header)" : ""}</p>
        {painting.note ? <p className="text-muted break-words">{painting.note}</p> : null}
        {editing ? <FieldsForm fields={FIELDS} initial={painting} submitLabel="Save painting" onSubmit={save} onCancel={() => setEditing(false)} /> : (
          <div className="flex flex-wrap gap-2">
            <button type="button" className={quietButtonClass} onClick={() => setEditing(true)}>Edit</button>
            {first ? null : <ActionButton action={() => change("PATCH", path, { move: "earlier" })}>Move earlier</ActionButton>}
            {last ? null : <ActionButton action={() => change("PATCH", path, { move: "later" })}>Move later</ActionButton>}
            {width >= COVER_MIN_WIDTH ? (
              <ActionButton action={() => change("PATCH", path, { cover: !cover })}>{cover ? "Stop using as page header" : "Use as page header"}</ActionButton>
            ) : null}
            <ActionButton action={() => change("DELETE", path)}>Remove</ActionButton>
          </div>
        )}
      </div>
    </li>
  );
}

export function PaintingsForm({ paintings, change }: { paintings: Painting[]; change: Change }) {
  return (
    <div className="space-y-4">
      <ul className="space-y-4">
        {paintings.map((painting, index) => (
          <PaintingRow key={painting.id} painting={painting} first={index === 0} last={index === paintings.length - 1} change={change} />
        ))}
      </ul>
      {paintings.length < MAX_ARTIST_PAINTINGS ? <AddPainting change={change} /> : (
        <p className="text-sm text-muted">You show {MAX_ARTIST_PAINTINGS} paintings, which is the most a page can have. Remove one to add another.</p>
      )}
    </div>
  );
}
