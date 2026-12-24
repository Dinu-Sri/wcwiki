"use client";

import { useRouter } from "next/navigation";
import { type ComponentType, useCallback, useEffect, useId, useState } from "react";
import { ActionButton } from "./ActionButton";
import { ErrorText, FieldsForm, quietButtonClass } from "./FieldsForm";
import { FactsPanel } from "./FactsPanel";
import { ImagesPanel } from "./ImagesPanel";
import { OwnerPanel } from "./OwnerPanel";
import { PublishPanel } from "./PublishPanel";
import { sendToProfiles } from "./send";
import { SourcesPanel } from "./SourcesPanel";
import type { ProfileItem, Send } from "./types";
import { WritingPanel } from "./WritingPanel";

type PanelProps = { profile: ProfileItem; send: Send; onUnsaved: (unsaved: boolean) => void };

const TABS: { name: string; Panel: ComponentType<PanelProps> }[] = [
  { name: "Sources", Panel: SourcesPanel },
  { name: "Facts", Panel: FactsPanel },
  { name: "Paintings and portrait", Panel: ImagesPanel },
  { name: "Writing", Panel: WritingPanel },
];

export function ProfileEditor({ id }: { id: string }) {
  const tabId = useId();
  const [profile, setProfile] = useState<ProfileItem | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState(0);
  const [unsaved, setUnsaved] = useState(false);
  const [renaming, setRenaming] = useState(false);
  const router = useRouter();

  const load = useCallback(async () => {
    const response = await fetch(`/api/admin/profiles/${id}`).catch(() => null);
    const answer = await response?.json().catch(() => null);
    if (response?.ok && answer) {
      setProfile(answer.data);
      setError(null);
    } else {
      setError(answer?.error ?? "The profile could not be loaded. Reload the page.");
    }
  }, [id]);
  useEffect(() => void load(), [load]);

  const send: Send = async (method, path, body) => {
    const result = await sendToProfiles(method, `/${id}${path}`, body);
    await load(); // after a refusal too, so the screen shows what others changed
    return result.error;
  };

  async function rename(values: Record<string, unknown>) {
    const problem = await send("PATCH", "", values);
    if (!problem) setRenaming(false);
    return problem;
  }
  async function remove() {
    const result = await sendToProfiles("DELETE", `/${id}`);
    if (!result.error) router.push("/admin/profiles");
    return result.error;
  }

  if (!profile) return error ? <ErrorText>{error}</ErrorText> : <p className="text-muted">Loading…</p>;
  const living = profile.kind === "LIVING";

  return (
    <div className="max-w-4xl space-y-6">
      <header className="space-y-3">
        <h1 className="text-2xl font-bold text-foreground">{profile.name}</h1>
        <p className="text-sm text-muted">
          {living ? "Living artist" : "Historical artist"}. {{ DRAFT: "Draft", IN_REVIEW: "In review", PUBLISHED: "Published" }[profile.state]}.
        </p>
        {renaming ? (
          <FieldsForm fields={[{ name: "name", label: "Artist name", type: "text", required: true }]} initial={{ name: profile.name }}
            submitLabel="Save name" onSubmit={rename} onCancel={() => setRenaming(false)} />
        ) : null}
        <div className="flex flex-wrap gap-2">
          {renaming ? null : <button type="button" onClick={() => setRenaming(true)} className={quietButtonClass}>Rename</button>}
          <ActionButton action={() => send("PATCH", "", { kind: living ? "HISTORICAL" : "LIVING" })}>
            {living ? "Change to historical artist" : "Change to living artist"}
          </ActionButton>
          {profile.live ? null : (
            <ActionButton action={remove} confirm="Delete this profile with its facts, sources, images and writing? This cannot be undone.">
              Delete profile
            </ActionButton>
          )}
        </div>
        <ErrorText>{error}</ErrorText>
      </header>
      <PublishPanel profile={profile} send={send} unsaved={unsaved} />
      {profile.live ? <OwnerPanel profileId={id} /> : null}

      <div role="tablist" aria-label="Profile parts" className="flex flex-wrap gap-1 border-b border-border">
        {TABS.map(({ name }, index) => (
          <button key={name} type="button" role="tab" id={`${tabId}-tab-${index}`} aria-controls={`${tabId}-panel-${index}`}
            aria-selected={tab === index} onClick={() => setTab(index)}
            className={`px-4 py-2 text-sm border-b-2 ${tab === index ? "border-primary text-foreground font-medium" : "border-transparent text-muted hover:text-foreground"}`}>
            {name}
          </button>
        ))}
      </div>
      {/* Every panel stays in the page so that switching tabs never loses typed text. */}
      {TABS.map(({ name, Panel }, index) => (
        <div key={name} role="tabpanel" id={`${tabId}-panel-${index}`} aria-labelledby={`${tabId}-tab-${index}`} hidden={tab !== index}>
          <Panel profile={profile} send={send} onUnsaved={setUnsaved} />
        </div>
      ))}
    </div>
  );
}
