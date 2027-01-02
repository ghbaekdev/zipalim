import { useEffect, useState } from 'react';

import type { MapListNotice, MapPlaceUnits } from './types';

type Loaded = Record<string, MapPlaceUnits[] | null>;

/** 고른 공고의 주택형별 금액을 받아 붙인다. 한 번 받은 공고는 다시 받지 않는다. */
export function useMapUnits(notice: MapListNotice | null) {
  /** 못 받은 공고는 null */
  const [loaded, setLoaded] = useState<Loaded>({});
  const key = notice?.key ?? null;
  const placeCount = notice?.places.length ?? 0;
  const units = key === null ? undefined : loaded[key];
  const loading = key !== null && units === undefined;

  useEffect(() => {
    if (key === null || !loading) return;
    const controller = new AbortController();

    async function load(target: string) {
      let result: MapPlaceUnits[] | null = null;
      try {
        const response = await fetch(`/api/housing/map/units/${encodeURIComponent(target)}`, {
          signal: controller.signal,
        });
        if (!response.ok) throw new Error(`map units ${response.status}`);
        const places: MapPlaceUnits[] = await response.json();
        // 그사이 공고가 다시 정리돼 단지 수가 달라졌으면 다른 단지의 금액을 붙이지 않는다.
        if (places.length === placeCount) result = places;
      } catch {
        // 아래에서 못 받은 것으로 적는다.
      }
      if (!controller.signal.aborted) setLoaded((current) => ({ ...current, [target]: result }));
    }

    void load(key);
    return () => controller.abort();
  }, [key, loading, placeCount]);

  function retry() {
    if (key === null) return;
    setLoaded((current) => {
      const next = { ...current };
      delete next[key];
      return next;
    });
  }

  return {
    notice:
      notice && units
        ? {
            ...notice,
            places: notice.places.map((place, index) => ({ ...place, ...units[index] })),
          }
        : notice,
    loading,
    failed: units === null,
    retry,
  };
}
