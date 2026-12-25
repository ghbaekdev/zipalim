'use client';

import { Minus, Plus } from 'lucide-react';
import { type ReactNode, useEffect, useEffectEvent, useRef, useState } from 'react';

import { cn } from '@/shared/lib/cn';
import type { Bounds } from '@/shared/lib/geo/bounds';
import { clusterPoints } from '@/shared/lib/kakao/clusterPoints';
import { declutterPoints } from '@/shared/lib/kakao/declutterPoints';
import { holdWheelWhileZooming } from '@/shared/lib/kakao/holdWheelWhileZooming';
import { loadKakaoMap } from '@/shared/lib/kakao/loadKakaoMap';
import { type MapPoint, MapPointTone, pinSize } from '@/shared/lib/kakao/mapPoint';
import {
  MAX_CLUSTER_FREE_LEVEL,
  moveTo,
  readView,
  toBounds,
  type View,
} from '@/shared/lib/kakao/mapViewport';

import Button from './Button';
import KakaoMapOverlay from './KakaoMapOverlay';
import KakaoMapPin from './KakaoMapPin';

type Props = {
  /** 카카오 JavaScript 키. 없으면 지도 대신 안내를 그린다. */
  appKey: string | undefined;
  points: MapPoint[];
  /** 바뀌면 이 범위가 모두 보이도록 지도를 옮긴다. */
  fitTo?: Bounds | null;
  /** 같은 fitTo로 다시 옮기고 싶을 때 바꾼다. 예: 사용자가 지도를 옮긴 뒤 같은 공고를 다시 고를 때 */
  fitRequest?: number;
  /**
   * false면 미리보기 지도다. 옮기거나 확대할 수 없고, 핀은 초점을 받지 않는 그림이며,
   * 불러오지 못해도 다시 시도 버튼을 두지 않는다.
   */
  interactive?: boolean;
  /** 멀리서 볼 때 가까운 기본 핀을 숫자 원으로 합친다. 강조·흐린 점은 합치지 않는다. */
  cluster?: boolean;
  /** 묶지 않을 때 겹치는 핀을 점으로 줄인다. 강조한 핀과 앞에 있는 핀이 자리를 먼저 차지한다. */
  declutter?: boolean;
  onSelect?: (id: string) => void;
  /** 지도를 다 옮긴 뒤 보이는 범위. 지도를 불러오지 못했으면 부르지 않는다. */
  onBoundsChange?: (bounds: Bounds) => void;
  onHover?: (id: string | null) => void;
  className?: string;
};

type LoadResult =
  { attempt: number; sdk: typeof kakao; map: kakao.maps.Map } | { attempt: number; error: true };

/** 처음 범위가 없을 때 보여줄 서울 시청 근처 */
const SEOUL = { lat: 37.5665, lng: 126.978 };
const DEFAULT_LEVEL = 8;
const OverlayZ = { MUTED: 1, DEFAULT: 2, CLUSTER: 3, ACTIVE: 4 } as const;

const CLUSTER_CLASS =
  'bg-primary relative grid size-10 place-items-center rounded-full text-sm font-bold text-white tabular-nums shadow-[0_0_0_6px_rgb(49_130_246/0.2)]';

const pinRank = ({ tone }: MapPoint) => Number(tone !== MapPointTone.ACTIVE);

function prefersReducedMotion(): boolean {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

export default function KakaoMap({
  appKey,
  points,
  fitTo = null,
  fitRequest = 0,
  interactive = true,
  cluster = true,
  declutter = false,
  onSelect,
  onBoundsChange,
  onHover,
  className,
}: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [attempt, setAttempt] = useState(0);
  const [result, setResult] = useState<LoadResult | null>(null);
  const [view, setView] = useState<View | null>(null);

  useEffect(() => {
    if (!appKey) return;
    let cancelled = false;
    loadKakaoMap(appKey).then(
      (sdk) => {
        const container = containerRef.current;
        if (cancelled || !container) return;
        const map = new sdk.maps.Map(container, {
          center: new sdk.maps.LatLng(SEOUL.lat, SEOUL.lng),
          level: DEFAULT_LEVEL,
        });
        setResult({ attempt, sdk, map });
      },
      () => {
        if (!cancelled) setResult({ attempt, error: true });
      },
    );
    return () => {
      cancelled = true;
    };
  }, [appKey, attempt]);

  const current = result?.attempt === attempt ? result : null;
  const ready = appKey && current && !('error' in current) ? current : null;
  const failed = !appKey || (current !== null && 'error' in current);
  const sdk = ready?.sdk ?? null;
  const map = ready?.map ?? null;

  useEffect(() => {
    if (!map) return;
    map.setDraggable(interactive);
    map.setZoomable(interactive);
  }, [map, interactive]);

  useEffect(() => {
    const container = containerRef.current;
    if (!sdk || !map || !container || !interactive) return;
    return holdWheelWhileZooming(sdk, map, container);
  }, [sdk, map, interactive]);

  // 처음 맞출 때는 바로, 그다음부터는 부드럽게(동작 줄이기 설정이면 바로) 옮긴다.
  const fittedRef = useRef<{ key: string | null; moved: boolean } | null>(null);
  const fitKey = fitTo
    ? `${fitTo.south},${fitTo.west},${fitTo.north},${fitTo.east},${fitRequest}`
    : null;
  useEffect(() => {
    if (!sdk || !map || fitKey === fittedRef.current?.key) return;
    const moved = fittedRef.current?.moved ?? false;
    fittedRef.current = { key: fitKey, moved: moved || fitKey !== null };
    if (!fitKey) return;
    const [south, west, north, east] = fitKey.split(',').map(Number);
    moveTo(sdk, map, { south, west, north, east }, moved && !prefersReducedMotion());
  }, [sdk, map, fitKey]);

  const syncView = useEffectEvent(() => {
    const width = containerRef.current?.clientWidth ?? 0;
    // 아직 자리를 잡지 못한(폭 0) 지도의 범위는 한 점이라 묶음 계산과 목록 범위를 망친다.
    if (!sdk || !map || width === 0) return;
    setView(readView(map, width));
    onBoundsChange?.(toBounds(map.getBounds()));
  });

  useEffect(() => {
    if (!sdk || !map) return;
    const onIdle = () => syncView();
    sdk.maps.event.addListener(map, 'idle', onIdle);
    syncView();
    const container = containerRef.current;
    const resize = new ResizeObserver(() => {
      map.relayout();
      syncView();
    });
    if (container) resize.observe(container);
    return () => {
      sdk.maps.event.removeListener(map, 'idle', onIdle);
      resize.disconnect();
    };
  }, [sdk, map]);

  function zoomBy(delta: number) {
    if (!map) return;
    map.setLevel(map.getLevel() + delta, { animate: !prefersReducedMotion() });
  }

  function zoomToCluster(bounds: Bounds) {
    if (!sdk || !map) return;
    const animate = !prefersReducedMotion();
    if (bounds.south === bounds.north && bounds.west === bounds.east) {
      const anchor = new sdk.maps.LatLng(bounds.south, bounds.west);
      map.setLevel(Math.max(map.getLevel() - 2, 1), { anchor, animate });
      return;
    }
    moveTo(sdk, map, bounds, animate);
  }

  const dots =
    declutter && view
      ? declutterPoints(
          points.toSorted((a, b) => pinRank(a) - pinRank(b)),
          view.metersPerPixel,
          pinSize,
        )
      : null;
  const shown = dots
    ? points.map((point) => (dots.has(point.id) ? { ...point, tone: MapPointTone.MUTED } : point))
    : points;
  const clusterable = shown.filter((point) => point.tone === MapPointTone.DEFAULT);
  const fixed = shown.filter((point) => point.tone !== MapPointTone.DEFAULT);
  const grouped =
    cluster && view && view.level > MAX_CLUSTER_FREE_LEVEL
      ? clusterPoints(clusterable, view.metersPerPixel, pinSize)
      : clusterable.map((point) => ({ kind: 'point' as const, point }));

  return (
    <div
      role="region"
      aria-label="지도"
      className={cn('bg-hub-soft relative isolate overflow-hidden', className)}
    >
      <div ref={containerRef} className="absolute inset-0" aria-busy={!ready && !failed} />

      {failed && (
        <div className="bg-hub-soft absolute inset-0 z-10 flex flex-col items-center justify-center gap-3 p-6 text-center">
          <p role="status" className="text-hub-ink text-sm font-semibold">
            지도를 불러오지 못했어요
          </p>
          {appKey && interactive && (
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 rounded-xl px-4 text-sm font-semibold"
              onClick={() => setAttempt((count) => count + 1)}
            >
              다시 시도
            </Button>
          )}
        </div>
      )}

      {sdk && map && (
        <>
          {[
            ...fixed,
            ...grouped.flatMap((item) => (item.kind === 'point' ? [item.point] : [])),
          ].map((point) => (
            <KakaoMapOverlay
              key={point.id}
              sdk={sdk}
              map={map}
              position={point.position}
              anchor="bottom"
              zIndex={
                point.tone === MapPointTone.ACTIVE
                  ? OverlayZ.ACTIVE
                  : point.tone === MapPointTone.MUTED
                    ? OverlayZ.MUTED
                    : OverlayZ.DEFAULT
              }
              onActivate={() => onSelect?.(point.id)}
              onHoverChange={(hovered) => onHover?.(hovered ? point.id : null)}
            >
              <KakaoMapPin point={point} interactive={interactive} />
            </KakaoMapOverlay>
          ))}
          {grouped.map(
            (item) =>
              item.kind === 'cluster' && (
                <KakaoMapOverlay
                  key={item.key}
                  sdk={sdk}
                  map={map}
                  position={item.position}
                  anchor="center"
                  zIndex={OverlayZ.CLUSTER}
                  onActivate={() => zoomToCluster(item.bounds)}
                >
                  {interactive ? (
                    <button
                      type="button"
                      aria-label={`이 근처 ${item.count}곳, 눌러서 확대`}
                      className={cn(
                        CLUSTER_CLASS,
                        "focus-visible:outline-hub-accent cursor-pointer before:absolute before:-inset-1 before:content-[''] focus-visible:outline-2 focus-visible:outline-offset-4",
                      )}
                    >
                      {item.count}
                    </button>
                  ) : (
                    <span
                      role="img"
                      aria-label={`이 근처 ${item.count}곳`}
                      className={CLUSTER_CLASS}
                    >
                      {item.count}
                    </span>
                  )}
                </KakaoMapOverlay>
              ),
          )}
        </>
      )}

      {ready && interactive && (
        <div className="absolute top-3 right-3 z-10 flex flex-col overflow-hidden rounded-[0.875rem] bg-white shadow-[0_2px_8px_rgb(25_31_40/0.14)]">
          <ZoomButton label="지도 확대" onClick={() => zoomBy(-1)}>
            <Plus aria-hidden="true" className="size-5" />
          </ZoomButton>
          <span aria-hidden="true" className="bg-hub-line mx-2 h-px" />
          <ZoomButton label="지도 축소" onClick={() => zoomBy(1)}>
            <Minus aria-hidden="true" className="size-5" />
          </ZoomButton>
        </div>
      )}
    </div>
  );
}

type ZoomButtonProps = { label: string; onClick: () => void; children: ReactNode };

function ZoomButton({ label, onClick, children }: ZoomButtonProps) {
  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="text-hub-ink hover:bg-hub-row-hover focus-visible:outline-hub-accent grid size-11 cursor-pointer place-items-center focus-visible:outline-2 focus-visible:-outline-offset-2 motion-safe:transition-colors"
    >
      {children}
    </button>
  );
}
