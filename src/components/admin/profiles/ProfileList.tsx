"use client";

import type { ProfileKind, ProfileState } from "@prisma/client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { ClaimsPanel } from "./ClaimsPanel";
import { ErrorText, FieldsForm } from "./FieldsForm";
import { ReportsPanel } from "./ReportsPanel";
import { RequestsPanel } from "./RequestsPanel";
import { sendToProfiles } from "./send";

type Row = { id: string; name: string; kind: ProfileKind; state: ProfileState; live: boolean; facts: number; blocked: number };

const STATES: Record<ProfileState, string> = { DRAFT: "Draft", IN_REVIEW: "In review", PUBLISHED: "Published" };

export function ProfileList({ artists }: { artists: { id: string; name: string }[] }) {
  const router = useRouter();
  const [rows, setRows] = useState<Row[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/admin/profiles")
      .then((response) => (response.ok ? response.json() : Promise.reject()))
      .then((answer) => setRows(answer.data))
      .catch(() => setError("The profiles could not be loaded. Reload the page."));
  }, []);

  async function create(body: Record<string, unknown>) {
    const result = await sendToProfiles("POST", "", body);
    if (result.id) router.push(`/admin/profiles/${result.id}`);
    return result.error;
  }

  return (
    <div className="max-w-4xl space-y-8">
      <h1 className="text-2xl font-bold text-foreground">Artist profiles</h1>
      <ClaimsPanel />
      <RequestsPanel />
      <ReportsPanel />
      <div className="grid gap-4 md:grid-cols-2">
        <section className="p-4 bg-card border border-border rounded-lg space-y-3">
          <h2 className="font-semibold text-foreground">New artist</h2>
          <FieldsForm submitLabel="Create profile" onSubmit={create} fields={[
            { name: "name", label: "Artist name", type: "text", required: true },
            {
              name: "kind", label: "Type", type: "select", required: true,
              options: [{ value: "LIVING", label: "Living artist" }, { value: "HISTORICAL", label: "Historical artist" }],
            },
          ]} />
        </section>
        <section className="p-4 bg-card border border-border rounded-lg space-y-3">
          <h2 className="font-semibold text-foreground">Artist already on wcWIKI</h2>
          <FieldsForm submitLabel="Start from this artist" onSubmit={create} fields={[{
            name: "artistId", label: "Artist", type: "select", required: true,
            options: artists.map((artist) => ({ value: artist.id, label: artist.name })),
          }]} />
        </section>
      </div>

      <ErrorText>{error}</ErrorText>
      {rows?.length === 0 ? <p className="text-muted">No profiles yet. Create the first one above.</p> : null}
      {rows?.length ? (
        <div className="overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead>
              <tr className="border-b border-border text-muted">
                <th className="py-2 pr-4">Artist</th><th className="py-2 pr-4">Type</th>
                <th className="py-2 pr-4">State</th><th className="py-2">Facts</th>
              </tr>
            </thead>
            <tbody>
              {rows.map((row) => (
                <tr key={row.id} className="border-b border-border">
                  <td className="py-3 pr-4"><Link href={`/admin/profiles/${row.id}`} className="text-primary underline">{row.name}</Link></td>
                  <td className="py-3 pr-4">{row.kind === "LIVING" ? "Living" : "Historical"}</td>
                  <td className="py-3 pr-4">{row.live && row.state !== "PUBLISHED" ? `Published, with changes ${row.state === "IN_REVIEW" ? "in review" : "in draft"}` : STATES[row.state]}</td>
                  <td className="py-3">{row.facts}{row.blocked ? ` (${row.blocked} without enough sources)` : ""}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      ) : null}
    </div>
  );
}
