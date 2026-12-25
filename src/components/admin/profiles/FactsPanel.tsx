"use client";

import type { FactKind, FactStatus } from "@prisma/client";
import { useId, useState } from "react";
import type { Verdict } from "@/lib/profiles/rules";
import { FACT_FIELDS, PLATFORMS } from "@/lib/profiles/values";
import { ActionButton } from "./ActionButton";
import { FieldsForm, type FormField, inputClass, quietButtonClass } from "./FieldsForm";
import type { FactItem, ProfileItem, Send, SourceItem } from "./types";

const KIND_NAMES: Record<FactKind, string> = {
  NAME: "Name", BIRTH: "Birth", DEATH: "Death", NATIONALITY: "Nationality", RESIDENCE: "Lives in", TRAINING: "Training",
  MEMBERSHIP: "Memberships", AWARD: "Awards", EXHIBITION: "Exhibitions", COLLECTION: "Collections", BOOK: "Books",
  PRESS: "Press", TEACHING: "Teaching", TECHNIQUE: "Technique", EVENT: "Life events", LINK: "Links",
};
const KINDS = Object.keys(KIND_NAMES) as FactKind[];
const STATUS_NAMES: Record<FactStatus, string> = { PROPOSED: "Proposed", APPROVED: "Approved", REJECTED: "Rejected" };
const VERDICT_NAMES: Record<Verdict["result"], string> = {
  CONFIRMED: "Confirmed", ACCORDING_TO_ARTIST: "According to the artist", DISPUTED: "Sources disagree", BLOCKED: "Needs more sources",
};

export const formFields = (kind: FactKind): FormField[] =>
  FACT_FIELDS[kind].map((field) =>
    field.type === "platform"
      ? { ...field, type: "select", options: PLATFORMS.map((value) => ({ value, label: value })) }
      : { ...field, type: field.type });

const factText = (fact: FactItem) =>
  FACT_FIELDS[fact.kind]
    .filter((field) => fact.value[field.name] !== undefined && fact.value[field.name] !== false)
    .map((field) => (field.type === "flag" ? field.label.toLowerCase() : fact.value[field.name]))
    .join(", ");

const evidenceFields = (sources: SourceItem[]): FormField[] => [
  {
    name: "sourceId", label: "Source", type: "select", required: true,
    options: sources.map((source) => ({ value: source.id, label: source.title })),
  },
  {
    name: "stance", label: "This source", type: "select", required: true,
    options: [{ value: "SUPPORTS", label: "supports the fact" }, { value: "CONTRADICTS", label: "says something else" }],
  },
  { name: "quote", label: "Quote", type: "longText", required: true, hint: "The words in the source, 300 characters at most" },
  { name: "locator", label: "Page or section", type: "text", hint: "A book needs its page number to count" },
  { name: "otherValue", label: "What it says instead", type: "text", hint: "Only when the source disagrees" },
  { name: "originalRecord", label: "This is the original record", type: "flag", hint: "Such as the award body's own list of winners" },
];

function Fact({ fact, sources, seen, send }: { fact: FactItem; sources: SourceItem[]; seen: string; send: Send }) {
  const [open, setOpen] = useState<"edit" | "evidence" | null>(null);
  const path = `/facts/${fact.id}`;
  const unused = sources.filter((source) => !fact.evidence.some((item) => item.sourceId === source.id));
  const closeWhenSaved = async (sending: Promise<string | null>) => {
    const error = await sending;
    if (!error) setOpen(null);
    return error;
  };
  const setStatus = (status: FactStatus) => () => send("PATCH", path, status === "APPROVED" ? { status, seen } : { status });

  return (
    <article className="p-4 bg-card border border-border rounded-lg space-y-3">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <h4 className="font-medium text-foreground">{factText(fact)}</h4>
        <p className="flex gap-2 text-sm">
          <span className="text-muted">{STATUS_NAMES[fact.status]}</span>
          <span className={fact.verdict.result === "BLOCKED" ? "text-red-700 dark:text-red-400" : "text-primary"}>
            {VERDICT_NAMES[fact.verdict.result]}
          </span>
        </p>
      </div>
      {fact.verdict.reasons.map((reason) => <p key={reason} className="text-sm text-muted">{reason}</p>)}

      <ul className="space-y-2">
        {fact.evidence.map((item) => (
          <li key={item.id} className="flex flex-wrap items-start justify-between gap-2 text-sm border-t border-border pt-2">
            <div className="min-w-0">
              <p className="text-foreground">
                {item.source.title}{item.locator ? `, ${item.locator}` : ""}{item.originalRecord ? " (original record)" : ""}
              </p>
              <p className="text-muted">“{item.quote}”</p>
              {item.stance === "CONTRADICTS" ? <p className="text-warm">Says instead: {item.otherValue || "not written yet"}</p> : null}
            </div>
            <ActionButton confirm="Delete this evidence?" action={() => send("DELETE", `${path}/evidence/${item.id}`)}>Remove</ActionButton>
          </li>
        ))}
      </ul>

      {open === "evidence" ? (
        <FieldsForm fields={evidenceFields(unused)} initial={{ stance: "SUPPORTS" }} submitLabel="Save evidence"
          onCancel={() => setOpen(null)} onSubmit={(values) => closeWhenSaved(send("POST", `${path}/evidence`, values))} />
      ) : null}
      {open === "edit" ? (
        <FieldsForm fields={formFields(fact.kind)} initial={fact.value} submitLabel="Save fact"
          onCancel={() => setOpen(null)} onSubmit={(value) => closeWhenSaved(send("PATCH", path, { value }))} />
      ) : null}
      {open === null ? (
        <div className="flex flex-wrap gap-2">
          {fact.status === "APPROVED"
            ? <ActionButton action={setStatus("PROPOSED")}>Withdraw approval</ActionButton>
            : <ActionButton primary action={setStatus("APPROVED")}>Approve</ActionButton>}
          {fact.status === "PROPOSED" ? <ActionButton action={setStatus("REJECTED")}>Reject</ActionButton> : null}
          <button type="button" onClick={() => setOpen("evidence")} className={quietButtonClass}>Add evidence</button>
          <button type="button" onClick={() => setOpen("edit")} className={quietButtonClass}>Edit</button>
          <ActionButton confirm="Delete this fact?" action={() => send("DELETE", path)}>Delete</ActionButton>
        </div>
      ) : null}
    </article>
  );
}

export function FactsPanel({ profile, send }: { profile: ProfileItem; send: Send }) {
  const id = useId();
  const [kind, setKind] = useState<FactKind>("BIRTH");
  const ready = profile.facts.filter((fact) => fact.status === "PROPOSED" && fact.verdict.result !== "BLOCKED").length;
  return (
    <div className="space-y-6">
      {ready > 1 ? (
        <section className="p-4 bg-card border border-border rounded-lg space-y-3">
          <h2 className="font-semibold text-foreground">Facts to check</h2>
          <p className="text-sm text-muted">{ready} proposed facts have enough sources. Read them below, reject any that are wrong, then approve the rest together.</p>
          <ActionButton primary action={() => send("POST", "/facts/approve", { seen: profile.updatedAt })}>Approve {ready} facts</ActionButton>
        </section>
      ) : null}
      <section className="p-4 bg-card border border-border rounded-lg space-y-3">
        <h2 className="font-semibold text-foreground">New fact</h2>
        <div>
          <label htmlFor={id} className="text-sm font-medium text-foreground">Kind of fact</label>
          <select id={id} className={inputClass} value={kind} onChange={(event) => setKind(event.target.value as FactKind)}>
            {KINDS.map((item) => <option key={item} value={item}>{KIND_NAMES[item]}</option>)}
          </select>
        </div>
        <FieldsForm key={kind} fields={formFields(kind)} submitLabel="Add fact"
          onSubmit={(value) => send("POST", "/facts", { kind, value })} />
      </section>
      {KINDS.filter((item) => profile.facts.some((fact) => fact.kind === item)).map((item) => (
        <section key={item} className="space-y-2">
          <h3 className="font-semibold text-foreground">{KIND_NAMES[item]}</h3>
          {profile.facts.filter((fact) => fact.kind === item).map((fact) => (
            <Fact key={fact.id} fact={fact} sources={profile.sources} seen={profile.updatedAt} send={send} />
          ))}
        </section>
      ))}
    </div>
  );
}
