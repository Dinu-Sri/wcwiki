"use client";

import { useSearchParams } from "next/navigation";
import { useMemo } from "react";
import { type Asked, choicesOf, choose, type Filter, labelOf, readAsked, type Sort, withQuery } from "@/lib/browse";

/** Filters live in the address, so Back, reload and shared links all keep them. */
export function useChosen<T>(items: T[], filters: Filter<T>[], sorts: Sort<T>[]) {
  const search = useSearchParams()?.toString() ?? "";
  // Opening a picture changes the address too, but not the list.
  const wanted = withQuery(search, { view: null, show: null });
  return useMemo(() => {
    const asked = readAsked(new URLSearchParams(wanted), filters, sorts);
    const chips = filters.flatMap((filter) => (asked[filter.name] ? [{ name: filter.name, label: labelOf(items, filter, asked[filter.name]) }] : []));
    return { asked, chips, shown: choose(items, asked, filters, sorts) };
  }, [filters, items, sorts, wanted]);
}

const change = (changes: Record<string, string | null>) =>
  window.history.pushState(null, "", location.pathname + withQuery(location.search, { ...changes, view: null, show: null }));

const field = "w-full min-h-11 rounded-lg border border-border bg-card text-foreground text-base sm:text-sm px-3 focus-visible:outline-3 focus-visible:outline-primary";

export function FilterBar<T>({ items, filters, sorts, asked, chips, count }: {
  items: T[]; filters: Filter<T>[]; sorts: Sort<T>[]; asked: Asked; chips: { name: string; label: string }[]; count: string;
}) {
  // A filter with one choice decides nothing.
  const useful = filters.map((filter) => ({ filter, choices: choicesOf(items, asked, filters, filter) }))
    .filter(({ filter, choices }) => asked[filter.name] || choices.length > 1);
  const clear = Object.fromEntries(filters.map(({ name }) => [name, null]));
  return (
    <div className="mb-5">
      <form role="search" aria-label="Filter and sort" className={`grid grid-cols-2 gap-x-3 gap-y-2.5 ${useful.length > 3 ? "md:grid-cols-5" : "md:grid-cols-4"}`} onSubmit={(event) => event.preventDefault()}>
        {useful.map(({ filter, choices }) => (
          <label key={filter.name} className="text-xs text-muted space-y-1 min-w-0">
            <span className="block">{filter.label}</span>
            <select value={asked[filter.name] ?? ""} onChange={(event) => change({ ...Object.fromEntries((filter.resets ?? []).map((name) => [name, null])), [filter.name]: event.target.value })}
              className={`${field} ${asked[filter.name] ? "border-primary font-medium" : ""}`}>
              <option value="">{filter.any}</option>
              {choices.map(({ value, label, count: found }) => <option key={value} value={value}>{label} ({found})</option>)}
            </select>
          </label>
        ))}
        <label className="text-xs text-muted space-y-1 min-w-0">
          <span className="block">Sort by</span>
          <select value={asked.sort ?? sorts[0].value} onChange={(event) => change({ sort: event.target.value === sorts[0].value ? null : event.target.value })} className={field}>
            {sorts.map(({ value, label }) => <option key={value} value={value}>{label}</option>)}
          </select>
        </label>
      </form>
      <div className="flex flex-wrap items-center gap-2 mt-3 min-h-11">
        <p role="status" className="text-sm text-muted mr-1">{count}</p>
        {chips.map(({ name, label }) => (
          <button key={name} type="button" onClick={() => change({ [name]: null })} aria-label={`Remove filter: ${label}`}
            className="inline-flex items-center gap-1.5 min-h-9 px-3 rounded-full bg-primary-light text-primary text-sm font-medium hover:bg-accent cursor-pointer">
            {label}<span aria-hidden="true">✕</span>
          </button>
        ))}
        {chips.length > 1 ? <button type="button" onClick={() => change(clear)} className="min-h-9 px-2 text-sm text-primary hover:underline cursor-pointer">Clear all</button> : null}
      </div>
    </div>
  );
}

/** "Paintings: Australia, Since 2000" */
export const listName = (name: string, chips: { label: string }[]) => (chips.length ? `${name}: ${chips.map(({ label }) => label).join(", ")}` : name);
