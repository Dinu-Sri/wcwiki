"use client";

import { useId } from "react";
import { inputClass, quietButtonClass } from "@/components/admin/profiles/FieldsForm";
import { MAX_WORKSHOPS, type Workshop } from "@/lib/profiles/artist-part";

const FIELDS: { name: keyof Workshop; label: string; type: string; required?: boolean }[] = [
  { name: "title", label: "Workshop title", type: "text", required: true }, { name: "place", label: "Place", type: "text", required: true },
  { name: "starts", label: "First day", type: "date", required: true }, { name: "ends", label: "Last day, if it is longer", type: "date" },
  { name: "url", label: "Web address for booking", type: "url" },
];

export function WorkshopsForm({ workshops, onChange }: { workshops: Workshop[]; onChange: (workshops: Workshop[]) => void }) {
  const id = useId();
  return (
    <div className="space-y-4">
      {workshops.map((workshop, index) => (
        <fieldset key={index} className="grid gap-3 sm:grid-cols-2 border-t border-border pt-4">
          <legend className="sr-only">Workshop {index + 1}</legend>
          {FIELDS.map(({ name, label, type, required }) => (
            <div key={name} className="min-w-0">
              <label htmlFor={`${id}-${index}-${name}`} className="text-sm font-medium text-foreground">{label}</label>
              <input id={`${id}-${index}-${name}`} type={type} required={required} maxLength={type === "text" ? 200 : undefined} className={inputClass}
                value={workshop[name] ?? ""}
                onChange={(event) => onChange(workshops.map((item, at) => (at === index ? { ...item, [name]: event.target.value } : item)))} />
            </div>
          ))}
          <div className="self-end">
            <button type="button" className={quietButtonClass} onClick={() => onChange(workshops.filter((_, at) => at !== index))}>
              Remove workshop {index + 1}
            </button>
          </div>
        </fieldset>
      ))}
      {workshops.length < MAX_WORKSHOPS ? (
        <button type="button" className={quietButtonClass} onClick={() => onChange([...workshops, { title: "", starts: "", ends: null, place: "", url: null }])}>
          Add workshop
        </button>
      ) : null}
    </div>
  );
}
