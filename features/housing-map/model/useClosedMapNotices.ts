import { useEffect, useEffectEvent, useState } from 'react';

import type { MapListNotice } from './types';

/**
 * 접수 종료 공고. 기본 화면에서는 숨기므로 필터로 고르거나 주소가 가리킬 때(`wanted`) 한 번 받는다.
 * 서버가 처음부터 보냈으면(`included`) 받지 않는다.
 */
export function useClosedMapNotices(
  included: boolean,
  wanted: boolean,
  onLoad: (closed: MapListNotice[]) => void,
) {
  const [closed, setClosed] = useState<MapListNotice[]>([]);
  const [done, setDone] = useState(included);
  const [failed, setFailed] = useState(false);
  const loading = wanted && !done && !failed;
  const handleLoad = useEffectEvent(onLoad);

  useEffect(() => {
    if (!loading) return;
    const controller = new AbortController();

    async function load() {
      try {
        const response = await fetch('/api/housing/map/closed', { signal: controller.signal });
        if (!response.ok) throw new Error(`closed notices ${response.status}`);
        const result: MapListNotice[] = await response.json();
        if (controller.signal.aborted) return;
        setClosed(result);
        setDone(true);
        handleLoad(result);
      } catch {
        if (!controller.signal.aborted) setFailed(true);
      }
    }

    void load();
    return () => controller.abort();
  }, [loading]);

  return { closed, loading, failed: wanted && failed, retry: () => setFailed(false) };
}
