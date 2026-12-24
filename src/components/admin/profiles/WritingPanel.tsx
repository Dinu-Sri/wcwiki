"use client";

import { useEffect, useId, useRef, useState } from "react";
import { buttonClass, ErrorText, inputClass, quietButtonClass } from "./FieldsForm";
import type { ProfileItem, Send, SourceItem } from "./types";

function TextWithSources({ label, value, rows, sources, onChange }: {
  label: string; value: string; rows: number; sources: SourceItem[]; onChange: (value: string) => void;
}) {
  const id = useId();
  const box = useRef<HTMLTextAreaElement>(null);
  function insert(sourceId: string) {
    const at = box.current?.selectionEnd ?? value.length;
    onChange(`${value.slice(0, at)}[source:${sourceId}]${value.slice(at)}`);
    box.current?.focus();
  }
  return (
    <div className="space-y-1">
      <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
      <textarea id={id} ref={box} rows={rows} className={inputClass} value={value} onChange={(event) => onChange(event.target.value)} />
      <select aria-label={`Add a source to: ${label}`} className={`${inputClass} sm:w-72`} value=""
        onChange={(event) => event.target.value && insert(event.target.value)}>
        <option value="">Add source at the cursor…</option>
        {sources.map((source) => <option key={source.id} value={source.id}>{source.title}</option>)}
      </select>
    </div>
  );
}

type Part = { key: number; title: string; text: string };

function Parts({ heading, titleLabel, textLabel, addLabel, removeLabel, parts, sources, onChange }: {
  heading: string; titleLabel: string; textLabel: string; addLabel: string; removeLabel: string;
  parts: Part[]; sources: SourceItem[]; onChange: (parts: Part[]) => void;
}) {
  const id = useId();
  const update = (key: number, change: Partial<Part>) =>
    onChange(parts.map((part) => (part.key === key ? { ...part, ...change } : part)));
  return (
    <section className="space-y-3">
      <h2 className="font-semibold text-foreground">{heading}</h2>
      {parts.map((part, index) => (
        <div key={part.key} className="p-4 bg-card border border-border rounded-lg space-y-3">
          <div>
            <label htmlFor={`${id}-${part.key}`} className="text-sm font-medium text-foreground">{titleLabel} {index + 1}</label>
            <input id={`${id}-${part.key}`} className={inputClass} value={part.title}
              onChange={(event) => update(part.key, { title: event.target.value })} />
          </div>
          <TextWithSources label={`${textLabel} ${index + 1}`} rows={6} value={part.text} sources={sources}
            onChange={(text) => update(part.key, { text })} />
          <button type="button" className={quietButtonClass}
            onClick={() => onChange(parts.filter((item) => item.key !== part.key))}>
            {removeLabel} {index + 1}
          </button>
        </div>
      ))}
      <button type="button" className={quietButtonClass}
        onClick={() => onChange([...parts, { key: Math.max(0, ...parts.map((part) => part.key)) + 1, title: "", text: "" }])}>
        {addLabel}
      </button>
    </section>
  );
}

export function WritingPanel({ profile, send, onUnsaved }: { profile: ProfileItem; send: Send; onUnsaved: (unsaved: boolean) => void }) {
  const [summary, setSummary] = useState(profile.summary ?? "");
  const [sections, setSections] = useState<Part[]>(profile.biography.map((item, key) => ({ key, title: item.heading, text: item.text })));
  const [questions, setQuestions] = useState<Part[]>(profile.questions.map((item, key) => ({ key, title: item.question, text: item.answer })));
  const written = {
    summary,
    biography: sections.map(({ title, text }) => ({ heading: title, text })),
    questions: questions.map(({ title, text }) => ({ question: title, answer: text })),
  };
  const [saved, setSaved] = useState(written);
  const [result, setResult] = useState<{ error: string | null } | null>(null);
  const [saving, setSaving] = useState(false);

  const unsaved = JSON.stringify(written) !== JSON.stringify(saved);
  useEffect(() => {
    onUnsaved(unsaved);
    if (!unsaved) return;
    const warn = (event: BeforeUnloadEvent) => event.preventDefault();
    window.addEventListener("beforeunload", warn);
    return () => window.removeEventListener("beforeunload", warn);
  }, [unsaved, onUnsaved]);

  async function save() {
    // Send only what changed, with the text it started from, so that nobody's work is replaced unseen.
    const names = (Object.keys(written) as (keyof typeof written)[]).filter(
      (name) => JSON.stringify(written[name]) !== JSON.stringify(saved[name])
    );
    if (!names.length) return setResult({ error: null });
    const pick = (from: typeof written) => Object.fromEntries(names.map((name) => [name, from[name]]));
    setSaving(true);
    const error = await send("PATCH", "", { ...pick(written), before: pick(saved) });
    setSaving(false);
    if (!error) setSaved(written);
    setResult({ error });
  }
  const changing = <T,>(set: (value: T) => void) => (value: T) => {
    setResult(null);
    set(value);
  };

  return (
    <div className="space-y-6">
      <TextWithSources label="Summary" rows={3} value={summary} sources={profile.sources} onChange={changing(setSummary)} />
      <Parts heading="Biography" titleLabel="Heading" textLabel="Section" addLabel="Add section" removeLabel="Remove section"
        parts={sections} sources={profile.sources} onChange={changing(setSections)} />
      <Parts heading="Questions people ask" titleLabel="Question" textLabel="Answer" addLabel="Add question" removeLabel="Remove question"
        parts={questions} sources={profile.sources} onChange={changing(setQuestions)} />
      <div className="flex flex-wrap items-center gap-3">
        <button type="button" disabled={saving} onClick={save} className={buttonClass}>{saving ? "Saving…" : "Save writing"}</button>
        <ErrorText>{result?.error}</ErrorText>
        <p role="status" className="text-sm text-muted">{result && !result.error ? "Saved" : ""}</p>
      </div>
    </div>
  );
}
