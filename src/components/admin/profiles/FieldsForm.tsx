"use client";

import { type FormEvent, type ReactNode, useId, useState } from "react";
import { noteLength } from "@/lib/profiles/image-rules";

export type FormField = {
  name: string;
  label: string;
  type: "text" | "longText" | "date" | "day" | "year" | "url" | "flag" | "select";
  required?: boolean;
  hint?: ReactNode;
  /** Show how many characters are written. */
  counted?: boolean;
  options?: { value: string; label: string }[];
};
export type FormValues = Record<string, string | boolean>;

export const inputClass = "w-full px-3 py-2 text-sm bg-background border border-border rounded-lg text-foreground";
export const buttonClass =
  "px-4 py-2 text-sm font-medium rounded-lg bg-primary text-white hover:bg-primary-hover disabled:opacity-60 transition-colors";
export const quietButtonClass =
  "px-3 py-1.5 text-sm rounded-lg border border-border text-foreground hover:bg-accent disabled:opacity-60 transition-colors";

export const ErrorText = ({ children }: { children: ReactNode }) =>
  children ? <p role="alert" className="text-sm text-red-700 dark:text-red-400">{children}</p> : null;

const startValue = (field: FormField, initial?: Record<string, unknown>) => {
  const value = initial?.[field.name];
  if (field.type === "flag") return value === true;
  return value === undefined || value === null ? "" : String(value);
};

function toSend(fields: FormField[], values: FormValues) {
  return Object.fromEntries(
    fields.map(({ name, type }) => {
      const value = values[name];
      if (typeof value === "boolean") return [name, value];
      if (!value.trim()) return [name, null];
      return [name, type === "year" ? Number(value) : value];
    })
  );
}

/** A form that keeps what was typed until the server accepts it. */
export function FieldsForm({ fields, initial, submitLabel, onSubmit, onCancel, children }: {
  fields: FormField[];
  initial?: Record<string, unknown>;
  submitLabel: string;
  onSubmit: (values: Record<string, unknown>) => Promise<string | null>;
  onCancel?: () => void;
  children?: ReactNode;
}) {
  const id = useId();
  const start = () => Object.fromEntries(fields.map((field) => [field.name, startValue(field, initial)])) as FormValues;
  const [values, setValues] = useState(start);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const set = (name: string, value: string | boolean) => setValues((old) => ({ ...old, [name]: value }));

  async function submit(event: FormEvent) {
    event.preventDefault();
    setSaving(true);
    const problem = await onSubmit(toSend(fields, values));
    setSaving(false);
    setError(problem);
    if (!problem) setValues(start());
  }

  return (
    <form onSubmit={submit} className="space-y-3">
      <div className="grid gap-3 sm:grid-cols-2">
        {fields.map((field) => {
          const inputId = `${id}-${field.name}`;
          const hintId = field.hint ? `${inputId}-hint` : undefined;
          const value = values[field.name];
          const common = { id: inputId, "aria-describedby": hintId, required: field.required };
          const label = <label htmlFor={inputId} className="text-sm font-medium text-foreground">{field.label}</label>;
          const hint = field.hint ? <p id={hintId} className="text-xs text-muted mt-1">{field.hint}</p> : null;

          if (field.type === "flag") {
            return (
              <div key={field.name} className="self-end pb-2">
                <div className="flex items-center gap-2">
                  <input id={inputId} aria-describedby={hintId} type="checkbox" checked={value === true}
                    onChange={(event) => set(field.name, event.target.checked)} />
                  {label}
                </div>
                {hint}
              </div>
            );
          }
          const text = String(value);
          return (
            <div key={field.name} className={field.type === "longText" ? "min-w-0 sm:col-span-2" : "min-w-0"}>
              {label}
              {field.type === "select" ? (
                <select {...common} className={inputClass} value={text} onChange={(event) => set(field.name, event.target.value)}>
                  <option value="">Choose…</option>
                  {field.options?.map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
                </select>
              ) : field.type === "longText" ? (
                <textarea {...common} rows={4} className={inputClass} value={text} onChange={(event) => set(field.name, event.target.value)} />
              ) : (
                <input {...common} className={inputClass} value={text}
                  type={field.type === "day" ? "date" : field.type === "year" ? "number" : field.type === "url" ? "url" : "text"}
                  onChange={(event) => set(field.name, event.target.value)} />
              )}
              {hint}
              {field.counted ? <p className="text-xs text-muted">{noteLength(text)} characters written</p> : null}
            </div>
          );
        })}
      </div>
      {children}
      <ErrorText>{error}</ErrorText>
      <div className="flex gap-2">
        <button type="submit" disabled={saving} className={buttonClass}>{saving ? "Saving…" : submitLabel}</button>
        {onCancel ? <button type="button" onClick={onCancel} className={quietButtonClass}>Cancel</button> : null}
      </div>
    </form>
  );
}
