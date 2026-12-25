"use client";

import { type ReactNode, useState } from "react";
import { buttonClass, ErrorText, quietButtonClass } from "./FieldsForm";

/** A button for one change. Shows the server's reason when the change is refused. */
export function ActionButton({ action, confirm, yes = "Yes, delete", no = "Keep", primary, children }: {
  action: () => Promise<string | null>;
  confirm?: string;
  yes?: string;
  no?: string;
  primary?: boolean;
  children: ReactNode;
}) {
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function run() {
    setAsking(false);
    setBusy(true);
    const problem = await action();
    setBusy(false);
    setError(problem);
  }

  if (asking) {
    return (
      <span className="inline-flex flex-wrap items-center gap-2 text-sm">
        {confirm}
        <button type="button" onClick={run} className={quietButtonClass}>{yes}</button>
        <button type="button" autoFocus onClick={() => setAsking(false)} className={quietButtonClass}>{no}</button>
      </span>
    );
  }
  return (
    <span className="inline-flex flex-wrap items-center gap-2">
      <button type="button" disabled={busy} onClick={confirm ? () => setAsking(true) : run}
        className={primary ? buttonClass : quietButtonClass}>
        {children}
      </button>
      <ErrorText>{error}</ErrorText>
    </span>
  );
}
