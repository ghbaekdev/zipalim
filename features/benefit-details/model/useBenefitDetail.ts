import { useEffect, useState } from 'react';

import type { Benefit } from '@/entities/benefits/model/types';

type DetailState = { benefit: Benefit | null; failed: boolean };

/** 펼친 혜택 한 건의 전체 내용을 받는다. */
export function useBenefitDetail(serviceId: string) {
  const [state, setState] = useState<DetailState>({ benefit: null, failed: false });
  const [attempt, setAttempt] = useState(0);

  function retry() {
    setState({ benefit: null, failed: false });
    setAttempt((current) => current + 1);
  }

  useEffect(() => {
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch(`/api/benefits/${encodeURIComponent(serviceId)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`benefit ${response.status}`);
        const benefit: Benefit = await response.json();
        if (!controller.signal.aborted) setState({ benefit, failed: false });
      } catch {
        if (!controller.signal.aborted) setState({ benefit: null, failed: true });
      }
    }

    void load();
    return () => controller.abort();
  }, [serviceId, attempt]);

  return { ...state, retry };
}
