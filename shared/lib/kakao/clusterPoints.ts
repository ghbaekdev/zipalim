import type { Bounds } from '@/shared/lib/geo/bounds';

type LatLng = { lat: number; lng: number };

type ClusterItem<T extends { id: string; position: LatLng }> =
  | { kind: 'point'; point: T }
  | {
      kind: 'cluster';
      /** 같은 칸이면 지도를 옮겨도 그대로인 key */
      key: string;
      ids: string[];
      count: number;
      /** 묶인 점들의 가운데 */
      position: LatLng;
      /** 묶인 점들을 모두 담는 범위. 누르면 이 범위로 확대한다. */
      bounds: Bounds;
    };

/** 한 칸의 화면 크기(px). 말풍선 핀 하나쯤의 너비다. */
const CELL_PX = 80;
/** 칸을 나누는 기준 위도. 한국 가운데쯤으로 고정해야 지도를 옮겨도 칸이 흔들리지 않는다. */
const REFERENCE_LAT = 36;
const METERS_PER_DEGREE_LAT = 110_574;
const METERS_PER_DEGREE_LNG = 111_320 * Math.cos((REFERENCE_LAT * Math.PI) / 180);

/** 화면에 그려질 핀의 크기(px). 핀은 좌표 위에 서고, 아래 꼬리만큼 떠 있다. */
export type PinSize = { width: number; height: number };

/** 묶음 원의 지름(바깥 테두리 포함, px) */
const CLUSTER_PX = 52;
/** 핀 꼬리 높이(px) */
const TAIL_PX = 6;
/** 핀끼리 이만큼은 떨어져 보이게 한다(px). */
const GAP_PX = 4;

type Box = { left: number; right: number; top: number; bottom: number };
type Group<T> = { key: string; members: T[] };

/**
 * 지금 확대 수준에서 화면상 가까운 점끼리 묶는다.
 * 먼저 세계에 고정된 격자(한 칸 CELL_PX)로 묶고, 그래도 화면에서 겹치는 핀·묶음은 더 묶는다.
 * 핀 크기를 모르면 한 칸 크기로 본다. 결과는 각 묶음에서 처음 나온 점의 순서를 따른다.
 */
export function clusterPoints<T extends { id: string; position: LatLng }>(
  points: T[],
  metersPerPixel: number,
  sizeOf: (point: T) => PinSize = () => ({ width: CELL_PX, height: 30 }),
): ClusterItem<T>[] {
  const cellMeters = CELL_PX * metersPerPixel;
  const cells = new Map<string, T[]>();

  for (const point of points) {
    const column = Math.floor((point.position.lng * METERS_PER_DEGREE_LNG) / cellMeters);
    const row = Math.floor((point.position.lat * METERS_PER_DEGREE_LAT) / cellMeters);
    const key = `${column}:${row}`;
    const members = cells.get(key);
    if (members) members.push(point);
    else cells.set(key, [point]);
  }

  const groups = mergeOverlaps(
    [...cells].map(([key, members]) => ({ key, members })),
    (group) => boxOf(group, metersPerPixel, sizeOf),
  );

  return groups.map(({ key, members }): ClusterItem<T> => {
    if (members.length === 1) return { kind: 'point', point: members[0] };
    const { lat, lng } = centerOf(members);
    const lats = members.map((member) => member.position.lat);
    const lngs = members.map((member) => member.position.lng);
    return {
      kind: 'cluster',
      key: `cluster:${key}`,
      ids: members.map((member) => member.id),
      count: members.length,
      position: { lat, lng },
      bounds: {
        south: Math.min(...lats),
        west: Math.min(...lngs),
        north: Math.max(...lats),
        east: Math.max(...lngs),
      },
    };
  });
}

/** 겹치는 묶음이 없어질 때까지 합친다. 합친 묶음은 먼저 나온 쪽의 key와 자리를 이어받는다. */
function mergeOverlaps<T>(groups: Group<T>[], boxOf: (group: Group<T>) => Box): Group<T>[] {
  let current = groups;
  for (;;) {
    const boxes = current.map(boxOf);
    const merged: Group<T>[] = [];
    const used = new Set<number>();
    let changed = false;
    for (let i = 0; i < current.length; i += 1) {
      if (used.has(i)) continue;
      const group = { key: current[i].key, members: [...current[i].members] };
      for (let j = i + 1; j < current.length; j += 1) {
        if (used.has(j) || !overlaps(boxes[i], boxes[j])) continue;
        group.members.push(...current[j].members);
        used.add(j);
        changed = true;
      }
      merged.push(group);
    }
    if (!changed) return merged;
    current = merged;
  }
}

function boxOf<T extends { position: LatLng }>(
  { members }: Group<T>,
  metersPerPixel: number,
  sizeOf: (point: T) => PinSize,
): Box {
  if (members.length > 1) {
    const { x, y } = toPixels(centerOf(members), metersPerPixel);
    const half = CLUSTER_PX / 2 + GAP_PX / 2;
    return { left: x - half, right: x + half, top: y - half, bottom: y + half };
  }
  return pointBox(members[0].position, metersPerPixel, sizeOf(members[0]));
}

function toPixels({ lat, lng }: LatLng, metersPerPixel: number) {
  return {
    x: (lng * METERS_PER_DEGREE_LNG) / metersPerPixel,
    // 화면의 y는 아래로 커진다.
    y: -(lat * METERS_PER_DEGREE_LAT) / metersPerPixel,
  };
}

/** 핀 하나가 화면에서 차지하는 자리(px) */
export function pointBox(
  position: LatLng,
  metersPerPixel: number,
  { width, height }: PinSize,
): Box {
  const { x, y } = toPixels(position, metersPerPixel);
  const half = width / 2 + GAP_PX / 2;
  return {
    left: x - half,
    right: x + half,
    top: y - TAIL_PX - height - GAP_PX / 2,
    bottom: y - TAIL_PX + GAP_PX / 2,
  };
}

export const overlaps = (a: Box, b: Box) =>
  a.left < b.right && b.left < a.right && a.top < b.bottom && b.top < a.bottom;

function centerOf(members: { position: LatLng }[]): LatLng {
  return {
    lat: members.reduce((sum, member) => sum + member.position.lat, 0) / members.length,
    lng: members.reduce((sum, member) => sum + member.position.lng, 0) / members.length,
  };
}
