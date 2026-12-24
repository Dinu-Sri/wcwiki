"use client";

import type { SourceLevel } from "@prisma/client";
import { useState } from "react";
import { groupSources } from "@/lib/profiles/same-source";
import { ActionButton } from "./ActionButton";
import { FieldsForm, type FormField, quietButtonClass } from "./FieldsForm";
import type { ProfileItem, Send, SourceItem } from "./types";

export const LEVEL_NAMES: Record<SourceLevel, string> = {
  OFFICIAL: "Museum, library, society or award body",
  BOOK: "Book or catalogue",
  PRESS: "Newspaper, magazine or gallery",
  ARTIST: "The artist's own site, book or account",
  LEAD: "Wikipedia, blog or sales site (a lead only)",
};

const FIELDS: FormField[] = [
  {
    name: "level", label: "Kind of source", type: "select", required: true,
    options: Object.entries(LEVEL_NAMES).map(([value, label]) => ({ value, label })),
  },
  { name: "title", label: "Title", type: "text", required: true },
  { name: "url", label: "Web address", type: "url" },
  { name: "isbn", label: "ISBN", type: "text", hint: "For a book without a web address" },
  { name: "publisher", label: "Publisher", type: "text" },
  { name: "author", label: "Author", type: "text" },
  { name: "publishedOn", label: "Published", type: "text", hint: "As printed, such as May 2003" },
  { name: "readAt", label: "Date you read it", type: "day", required: true },
  { name: "archivedUrl", label: "Archived copy", type: "url" },
];

/** The usual fields, plus a choice of the other source that this one repeats. */
function fieldsFor(sources: SourceItem[], own?: SourceItem): FormField[] {
  const options = new Map<string, string[]>();
  for (const source of sources) {
    if (source.id === own?.id) continue;
    const mark = source.originGroup ?? source.id;
    options.set(mark, [...(options.get(mark) ?? []), source.title]);
  }
  // Keep a mark whose other source was deleted, so that saving does not drop it.
  if (own?.originGroup && !options.has(own.originGroup)) options.set(own.originGroup, ["Current group"]);
  return [...FIELDS, {
    name: "originGroup", label: "Same text as", type: "select",
    hint: "Choose the source that carries the same text. The two then count as one.",
    options: [...options].map(([value, titles]) => ({ value, label: titles.join(", ") })),
  }];
}

const today = () => new Date().toISOString().slice(0, 10);

function SourceRow({ source, sources, send }: { source: SourceItem; sources: SourceItem[]; send: Send }) {
  const [editing, setEditing] = useState(false);
  const path = `/sources/${source.id}`;
  const groups = groupSources(sources);
  const same = sources.filter((other) => other.id !== source.id && groups.get(other.id) === groups.get(source.id));
  if (editing) {
    return (
      <li className="p-4 bg-card border border-border rounded-lg">
        <FieldsForm
          fields={fieldsFor(sources, source)} initial={{ ...source, readAt: source.readAt.slice(0, 10) }} submitLabel="Save source"
          onCancel={() => setEditing(false)}
          onSubmit={async (values) => {
            const error = await send("PATCH", path, values);
            if (!error) setEditing(false);
            return error;
          }}
        />
      </li>
    );
  }
  return (
    <li className="p-4 bg-card border border-border rounded-lg flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0">
        <p className="font-medium text-foreground">
          {source.url ? <a href={source.url} target="_blank" rel="noopener noreferrer" className="underline">{source.title}</a> : source.title}
        </p>
        <p className="text-sm text-muted">
          {[LEVEL_NAMES[source.level], source.publisher, source.publishedOn].filter(Boolean).join(", ")}
        </p>
        {same.length ? <p className="text-sm text-muted">Counts as one with: {same.map((other) => other.title).join(", ")}</p> : null}
      </div>
      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={() => setEditing(true)} className={quietButtonClass}>Edit</button>
        <ActionButton confirm="Delete this source?" action={() => send("DELETE", path)}>Delete</ActionButton>
      </div>
    </li>
  );
}

export function SourcesPanel({ profile, send }: { profile: ProfileItem; send: Send }) {
  return (
    <div className="space-y-6">
      <section className="p-4 bg-card border border-border rounded-lg space-y-3">
        <h2 className="font-semibold text-foreground">New source</h2>
        <FieldsForm fields={fieldsFor(profile.sources)} initial={{ readAt: today() }} submitLabel="Add source"
          onSubmit={(values) => send("POST", "/sources", values)} />
      </section>
      <ul className="space-y-2">
        {profile.sources.map((source) => <SourceRow key={source.id} source={source} sources={profile.sources} send={send} />)}
      </ul>
    </div>
  );
}
