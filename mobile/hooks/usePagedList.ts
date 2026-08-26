import { useCallback, useEffect, useRef, useState } from "react";
import { ApiError } from "@/src/api/client";
import type { ListResponse } from "@/src/api/types";

export function usePagedList<T>(
  loader: (offset: number) => Promise<ListResponse<T[]>>,
  deps: unknown[] = []
) {
  const [items, setItems] = useState<T[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadingMore, setLoadingMore] = useState(false);
  const [hasMore, setHasMore] = useState(false);
  const offsetRef = useRef(0);

  const reload = useCallback(async () => {
    setLoading(true);
    setError(null);
    offsetRef.current = 0;
    try {
      const result = await loader(0);
      const data = result.data ?? [];
      setItems(data);
      setHasMore(Boolean(result.page?.hasMore));
      offsetRef.current = result.page?.nextCursor
        ? Number(result.page.nextCursor)
        : data.length;
    } catch (caught) {
      setItems([]);
      setHasMore(false);
      setError(
        caught instanceof ApiError ? caught.message : "Check your connection and try again."
      );
    } finally {
      setLoading(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);

  const loadMore = useCallback(async () => {
    if (!hasMore || loading || loadingMore) return;
    setLoadingMore(true);
    try {
      const result = await loader(offsetRef.current);
      const data = result.data ?? [];
      setItems((current) => [...current, ...data]);
      setHasMore(Boolean(result.page?.hasMore));
      offsetRef.current = result.page?.nextCursor
        ? Number(result.page.nextCursor)
        : offsetRef.current + data.length;
    } catch (caught) {
      setError(
        caught instanceof ApiError ? caught.message : "Check your connection and try again."
      );
    } finally {
      setLoadingMore(false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMore, loading, loadingMore, ...deps]);

  useEffect(() => {
    reload();
  }, [reload]);

  return { items, error, loading, loadingMore, hasMore, reload, loadMore };
}
