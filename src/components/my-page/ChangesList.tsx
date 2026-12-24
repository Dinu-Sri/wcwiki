"use client";

import { ActionButton } from "@/components/admin/profiles/ActionButton";
import type { ArtistPart } from "@/lib/profiles/artist-part";
import { formatDate } from "@/lib/profiles/wording";

export type ArtistChange = { id: string; action: string; target: string; before: unknown; after: unknown; createdAt: string; byStaff: boolean };

const PART_NAMES: [keyof ArtistPart, string][] = [["statement", "statement"], ["links", "links"], ["workshops", "workshops"], ["contact", "contact"]];
const titleOf = (value: unknown) => `“${(value as { title?: string } | null)?.title ?? "a painting"}”`;

function describe({ action, target, before, after }: ArtistChange) {
  const undo = action === "undo";
  if (target === "artist:part") {
    const [old, now] = [before, after] as (Partial<ArtistPart> | null)[];
    const names = PART_NAMES.filter(([key]) => JSON.stringify(old?.[key]) !== JSON.stringify(now?.[key])).map(([, name]) => name);
    return `${undo ? "Put back" : "Changed"} the ${names.join(", ") || "text"}`;
  }
  if (target === "artist:cover") return undo ? "Put back the page header" : "Changed the page header";
  if (target === "artist:order") return undo ? "Put back the order of paintings" : "Changed the order of paintings";
  if (action === "remove for good") return `Deleted ${titleOf(before)}`;
  if (!before) return `${undo ? "Put back" : "Added"} ${titleOf(after)}`;
  if (!after) return `Removed ${titleOf(before)}`;
  return `${undo ? "Put back" : "Changed"} the details of ${titleOf(after)}`;
}

export function ChangesList({ changes, onUndo, disabled }: {
  changes: ArtistChange[]; onUndo: (id: string) => Promise<string | null>; disabled?: string | null;
}) {
  if (!changes.length) return <p className="text-sm text-muted">No changes yet.</p>;
  return (
    <>
      {disabled ? <p className="text-sm text-muted">{disabled}</p> : null}
      <ul className="text-sm">
        {changes.map((change) => {
          const statement = change.target === "artist:part" ? (change.after as ArtistPart | null)?.statement : null;
          return (
            <li key={change.id} className="flex flex-wrap items-start justify-between gap-2 border-t border-border py-3">
              <div className="min-w-0 flex-1 basis-60">
                <p className="text-foreground break-words">{describe(change)}{change.byStaff ? ", by wcWIKI staff" : ""}</p>
                <p className="text-muted">{formatDate(change.createdAt.slice(0, 10))}</p>
                {statement ? <p className="text-muted line-clamp-2 break-words">{statement}</p> : null}
              </div>
              {change.action === "remove for good" || disabled ? null : <ActionButton action={() => onUndo(change.id)}>Undo</ActionButton>}
            </li>
          );
        })}
      </ul>
    </>
  );
}
