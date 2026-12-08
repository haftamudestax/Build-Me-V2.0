import { useCallback, useEffect, useState } from "react";

export type Fetcher<T> = (signal: AbortSignal) => Promise<T>;

interface Settled<T> {
  fetcher: Fetcher<T>;
  token: number;
  data: T | null;
  error: string | null;
}

/**
 * Loads data and reloads it whenever `fetcher` changes. Wrap the fetcher in
 * useCallback, with the filters as its dependencies.
 */
export function useApiData<T>(fetcher: Fetcher<T>) {
  const [token, setToken] = useState(0);
  const [settled, setSettled] = useState<Settled<T> | null>(null);

  useEffect(() => {
    const controller = new AbortController();

    fetcher(controller.signal)
      .then((data) => {
        if (!controller.signal.aborted) {
          setSettled({ fetcher, token, data, error: null });
        }
      })
      .catch((caught: unknown) => {
        if (controller.signal.aborted) return;

        setSettled({
          fetcher,
          token,
          data: null,
          error:
            caught instanceof Error ? caught.message : "Unable to load data.",
        });
      });

    return () => controller.abort();
  }, [fetcher, token]);

  const isCurrent =
    settled !== null && settled.fetcher === fetcher && settled.token === token;

  const reload = useCallback(() => setToken((value) => value + 1), []);

  return {
    // Keep showing the last result while the next one loads.
    data: settled?.data ?? null,
    error: isCurrent ? settled.error : null,
    loading: !isCurrent,
    reload,
  };
}