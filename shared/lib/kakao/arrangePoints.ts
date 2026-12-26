import { clusterPoints } from './clusterPoints.ts';
import { declutterPoints } from './declutterPoints.ts';
import type { MapPoint } from './mapPoint';
import { MapPointTone, pinSize } from './mapPoint.ts';
import type { View } from './mapViewport';
import { MAX_CLUSTER_FREE_LEVEL } from './mapViewport.ts';

type Cluster = Extract<ReturnType<typeof clusterPoints<MapPoint>>[number], { kind: 'cluster' }> & {
  /** 강조한 점이 들어 있는지 */
  active: boolean;
};

type Options = { cluster: boolean; declutter: boolean };

const isActive = ({ tone }: MapPoint) => tone === MapPointTone.ACTIVE;

/**
 * 지금 보이는 지도에 그릴 핀과 묶음. 화면 크기를 모르면 겹침을 알 수 없어 아무것도 그리지 않는다.
 * 강조한 점도 묶음에 그대로 둔다. 빼내면 단지가 많은 공고의 핀이 한꺼번에 펼쳐진다.
 */
export function arrangePoints(
  points: MapPoint[],
  view: View | null,
  { cluster, declutter }: Options,
): { pins: MapPoint[]; clusters: Cluster[] } {
  if (!view) return { pins: [], clusters: [] };
  if (declutter) {
    const byRank = points.toSorted((a, b) => Number(isActive(b)) - Number(isActive(a)));
    const dots = declutterPoints(byRank, view.metersPerPixel, pinSize);
    const pins = points.map((point) =>
      dots.has(point.id) ? { ...point, tone: MapPointTone.MUTED } : point,
    );
    return { pins, clusters: [] };
  }
  if (!cluster || view.level <= MAX_CLUSTER_FREE_LEVEL) return { pins: points, clusters: [] };
  const activeIds = new Set(points.filter(isActive).map(({ id }) => id));
  const items = clusterPoints(points, view.metersPerPixel, pinSize);
  return {
    pins: items.flatMap((item) => (item.kind === 'point' ? [item.point] : [])),
    clusters: items.flatMap((item) =>
      item.kind === 'cluster'
        ? [{ ...item, active: item.ids.some((id) => activeIds.has(id)) }]
        : [],
    ),
  };
}
