"use client";

import { useState } from "react";
import { ActionButton } from "./ActionButton";
import { FieldsForm, quietButtonClass } from "./FieldsForm";
import type { ProfileItem, Send } from "./types";

const day = (date: string) => new Date(date).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric" });

export function PublishPanel({ profile, send, unsaved }: { profile: ProfileItem; send: Send; unsaved: boolean }) {
  const [takingDown, setTakingDown] = useState(false);
  const { live, problems, state } = profile;
  const proposed = profile.facts.filter((fact) => fact.status === "PROPOSED");
  const ready = proposed.filter((fact) => fact.verdict.result !== "BLOCKED").length;
  const unproven = proposed.length - ready;
  const readyFacts = ready === 1 ? "1 fact is ready but not approved" : `${ready} facts are ready but not approved`;
  const upToDate = live && state === "PUBLISHED";

  return (
    <section aria-label="Publishing" className="p-4 bg-card border border-border rounded-lg space-y-3">
      {live && profile.publishedAt ? (
        <p className="text-sm text-foreground">
          Public since {day(profile.firstPublishedAt ?? profile.publishedAt)}, last published {day(profile.publishedAt)}.
          {upToDate ? "" : " Your later changes are not public until you publish again."}
        </p>
      ) : <p className="text-sm text-foreground">Visitors cannot see this profile yet.</p>}

      {upToDate ? null : problems.length ? (
        <div className="text-sm">
          <p className="font-medium text-foreground">Before you can publish:</p>
          <ul className="list-disc pl-5 text-foreground">{problems.map((problem) => <li key={problem}>{problem}</li>)}</ul>
        </div>
      ) : (
        <p className="text-sm font-medium text-foreground">
          Ready to publish{state === "IN_REVIEW" ? "" : " after review"}.
        </p>
      )}
      {ready ? (
        <div className="p-3 border-l-4 border-warm bg-background text-sm text-foreground">
          <p className="font-medium">{readyFacts}.</p>
          <p>
            The side panel, links, awards and timeline show approved facts only. Check them on the Facts tab and approve them
            {upToDate ? ", then send the page to review and publish it again." : " before you publish."}
          </p>
        </div>
      ) : null}
      {unproven && !upToDate ? (
        <p className="text-sm text-muted">{unproven === 1 ? "1 proposed fact needs" : `${unproven} proposed facts need`} more sources and will stay out.</p>
      ) : null}

      {unsaved ? <p role="status" className="text-sm font-medium text-foreground">You have unsaved writing. Save it before you preview or publish.</p> : null}

      <div className="flex flex-wrap items-center gap-2">
        {unsaved ? null : <a href={`/artist-preview/${profile.id}`} target="_blank" className={quietButtonClass}>Preview</a>}
        {unsaved ? null : state === "IN_REVIEW" ? (
          <>
            <ActionButton primary confirm={ready ? `${readyFacts}. Publish without them?` : undefined} yes="Publish without them" no="Go back"
              action={() => send("POST", "/publish", { seen: profile.updatedAt })}>Publish</ActionButton>
            <ActionButton action={() => send("PATCH", "", { state: "DRAFT" })}>Return to draft</ActionButton>
          </>
        ) : upToDate ? null : (
          <ActionButton primary action={() => send("PATCH", "", { state: "IN_REVIEW" })}>Send to review</ActionButton>
        )}
        {live ? <a href={`/artists/${profile.slug}`} target="_blank" className={quietButtonClass}>View live page</a> : null}
        {live && !takingDown ? <button type="button" onClick={() => setTakingDown(true)} className={quietButtonClass}>Take down</button> : null}
      </div>
      {live && takingDown ? (
        <FieldsForm submitLabel="Take the page down" onCancel={() => setTakingDown(false)}
          fields={[{ name: "reason", label: "Why", type: "text", required: true, hint: "Kept in the history. Visitors do not see it" }]}
          onSubmit={async (values) => {
            const problem = await send("DELETE", "/publish", values);
            if (!problem) setTakingDown(false);
            return problem;
          }} />
      ) : null}
    </section>
  );
}
