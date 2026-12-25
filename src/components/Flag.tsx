import type { FlagInfo } from "@/lib/flags";

/** A small country flag. Emoji flags do not show on Windows, so these are drawings. */
export function Flag({ flag, className = "" }: { flag?: FlagInfo | null; className?: string }) {
  if (!flag) return null;
  return (
    <img src={`/flags/${flag.code}.svg`} alt={flag.label} title={flag.label} width={21} height={14}
      className={`inline-block shrink-0 rounded-[2px] ring-1 ring-black/10 ${className}`} style={{ width: "1.5em", height: "1em" }} />
  );
}
