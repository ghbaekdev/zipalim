import { useEffect, useState } from 'react';

type RequestState<T> = {
  data: T | null;
  error: string | null;
  loading: boolean;
};

export function useGov24Request<T>(url: string) {
  const [state, setState] = useState<RequestState<T>>({ data: null, error: null, loading: true });
  const [attempt, setAttempt] = useState(0);

  function retry() {
    setState((current) => ({ ...current, error: null, loading: true }));
    setAttempt((current) => current + 1);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(url, { signal: controller.signal });
        const result = await response.json();
        if (!response.ok) throw new Error(result.error || '요청을 완료하지 못했어요.');
        if (!controller.signal.aborted) setState({ data: result, error: null, loading: false });
      } catch (error) {
        if (!controller.signal.aborted) {
          setState((current) => ({
            ...current,
            error: error instanceof Error ? error.message : '요청을 완료하지 못했어요.',
            loading: false,
          }));
        }
      }
    }

    void load();
    return () => controller.abort();
  }, [attempt, url]);

  return { ...state, retry };
}
