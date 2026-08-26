import { useCallback, useEffect, useState } from "react";
import { ApiError } from "@/src/api/client";

export function useAsync<T>(loader: () => Promise<T>, deps: unknown[] = []) {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    setData(null);
    try {
      const result = await loader();
      setData(result);
    } catch (caught) {
      const message =
        caught instanceof ApiError
          ? caught.message
          : "Check your connection and try again.";
      setError(message);
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  useEffect(() => {
    reload();
  }, [reload]);

  return { data, error, loading, reload };
}
