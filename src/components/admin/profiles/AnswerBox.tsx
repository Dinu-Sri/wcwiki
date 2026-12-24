"use client";

import { useId, useState } from "react";
import { ActionButton } from "./ActionButton";
import { inputClass } from "./FieldsForm";

/** Say yes or no to a person, with words they will read. */
export function AnswerBox({ label, accept, decline, onAnswer }: {
  label: string; accept: string; decline: string; onAnswer: (accepted: boolean, text: string) => Promise<string | null>;
}) {
  const id = useId();
  const [text, setText] = useState("");
  return (
    <div className="space-y-2">
      <label htmlFor={id} className="text-sm font-medium text-foreground">{label}</label>
      <textarea id={id} rows={2} maxLength={1000} className={inputClass} value={text} onChange={(event) => setText(event.target.value)} />
      <div className="flex flex-wrap gap-2">
        <ActionButton primary action={() => onAnswer(true, text)}>{accept}</ActionButton>
        <ActionButton action={() => onAnswer(false, text)}>{decline}</ActionButton>
      </div>
    </div>
  );
}
