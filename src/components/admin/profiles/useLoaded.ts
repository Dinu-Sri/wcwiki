"use client";

import { useCallback, useEffect, useState } from "react";
import { sendTo } from "./send";

/** Reads "data" from an address. "change" sends something and then reads it again. */
export function useLoaded<T>(url: string) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    const response = await fetch(url).catch(() => null);
    const answer = await response?.json().catch(() => null);
    const found = response?.ok && answer ? (answer.data as T) : null;
    if (response?.ok) setData(found);
    setError(response?.ok ? null : answer?.error ?? "This could not be loaded. Reload the page.");
    return found;
  }, [url]);
  useEffect(() => void load(), [load]);

  const change = async (method: "POST" | "PATCH" | "DELETE", path: string, body?: unknown) => {
    const result = await sendTo(method, path, body);
    await load(); // after a refusal too, so the screen shows what others changed
    return result.error;
  };
  return { data, error, load, change };
}
