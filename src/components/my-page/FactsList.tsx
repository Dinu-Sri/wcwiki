"use client";

import type { ArtistRequestKind, ArtistRequestStatus, FactKind } from "@prisma/client";
import { useId, useState } from "react";
import { formFields } from "@/components/admin/profiles/FactsPanel";
import { FieldsForm, type FormField, inputClass, quietButtonClass } from "@/components/admin/profiles/FieldsForm";
import type { PublishedFact } from "@/lib/profiles/published";
import { type FactValue, NEW_FACT_KINDS } from "@/lib/profiles/values";
import { FACT_NAMES, factText, formatDate } from "@/lib/profiles/wording";
import type { Change } from "./PaintingsForm";

export type Request = {
  id: string; kind: ArtistRequestKind; factId: string | null; factKind: FactKind | null; value: FactValue | null;
  message: string; status: ArtistRequestStatus; answer: string | null; createdAt: string;
};

const PROOF: FormField = { name: "proofUrl", label: "Web address that shows it", type: "url", hint: "Optional, but it helps us check faster" };
const STATUS: Record<ArtistRequestStatus, string> = { OPEN: "Staff are checking this", ACCEPTED: "Accepted", DECLINED: "Not changed" };

function NewFact({ change, onDone }: { change: Change; onDone: () => void }) {
  const id = useId();
  const [kind, setKind] = useState<FactKind>("AWARD");
  async function send({ proofUrl, message, ...value }: Record<string, unknown>) {
    const problem = await change("POST", "/api/my-page/requests", { kind: "NEW_FACT", factKind: kind, value, proofUrl, message });
    if (!problem) onDone();
    return problem;
  }
  return (
    <div className="space-y-3 border-t border-border pt-4">
      <div>
        <label htmlFor={id} className="text-sm font-medium text-foreground">Kind of fact</label>
        <select id={id} className={inputClass} value={kind} onChange={(event) => setKind(event.target.value as FactKind)}>
          {NEW_FACT_KINDS.map((item) => <option key={item} value={item}>{FACT_NAMES[item]}</option>)}
        </select>
      </div>
      <FieldsForm key={kind} submitLabel="Send to staff" onSubmit={send} onCancel={onDone}
        fields={[...formFields(kind), PROOF, { name: "message", label: "Anything we should know", type: "longText" }]} />
    </div>
  );
}

function FactRow({ fact, waiting, change }: { fact: PublishedFact; waiting: boolean; change: Change }) {
  const [open, setOpen] = useState(false);
  async function send(values: Record<string, unknown>) {
    const problem = await change("POST", "/api/my-page/requests", { kind: "DISPUTE", factId: fact.id, ...values });
    if (!problem) setOpen(false);
    return problem;
  }
  return (
    <li className="border-t border-border py-3 space-y-3 text-sm">
      <div className="flex flex-wrap items-start justify-between gap-2">
        <p className="min-w-0 flex-1 basis-60 break-words"><span className="text-muted">{FACT_NAMES[fact.kind]}:</span> {factText(fact)}</p>
        {waiting ? <span className="text-muted">{STATUS.OPEN}</span> : open ? null : (
          <button type="button" className={quietButtonClass} onClick={() => setOpen(true)}>This is wrong</button>
        )}
      </div>
      {open ? (
        <FieldsForm submitLabel="Send to staff" onSubmit={send} onCancel={() => setOpen(false)}
          fields={[{ name: "message", label: "What is wrong, and what is right?", type: "longText", required: true }, PROOF]} />
      ) : null}
    </li>
  );
}

export function FactsList({ facts, requests, change }: { facts: PublishedFact[]; requests: Request[]; change: Change }) {
  const [adding, setAdding] = useState(false);
  const waiting = new Set(requests.filter((request) => request.status === "OPEN").map((request) => request.factId));
  return (
    <div className="space-y-4">
      <ul>{facts.map((fact) => <FactRow key={fact.id} fact={fact} waiting={waiting.has(fact.id)} change={change} />)}</ul>
      {adding ? <NewFact change={change} onDone={() => setAdding(false)} /> : (
        <button type="button" className={quietButtonClass} onClick={() => setAdding(true)}>Add an award or other fact</button>
      )}
      {requests.length ? (
        <div className="space-y-2">
          <h3 className="font-medium text-foreground">What you asked us</h3>
          <ul className="text-sm">
            {requests.map((request) => (
              <li key={request.id} className="border-t border-border py-3 space-y-1 break-words">
                <p>
                  {request.kind === "DISPUTE" ? "Wrong: " : "New: "}
                  {request.factKind && request.value ? `${FACT_NAMES[request.factKind]}, ${factText({ kind: request.factKind, value: request.value })}` : null}
                </p>
                <p className="text-muted">{STATUS[request.status]}. Sent {formatDate(request.createdAt.slice(0, 10))}.</p>
                {request.answer ? <p>Staff wrote: {request.answer}</p> : null}
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </div>
  );
}
