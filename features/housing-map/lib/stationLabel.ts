import type { MapPlace } from '../model/types';

export type StationLabel = { name: string; line: string | null; distanceM: number };

/** 카카오 지하철역 이름 '남한산성입구역 8호선' → 역 이름과 노선. 노선이 없으면 null */
export function splitStationName(value: string): { name: string; line: string | null } {
  const [name = '', ...rest] = value.trim().split(/\s+/);
  return { name, line: rest.length ? rest.join(' ') : null };
}

/** 정확한 위치인 주소 가운데 역에 가장 가까운 곳의 역. 없으면 null */
export function nearestStation(places: MapPlace[]): StationLabel | null {
  let nearest: MapPlace['station'] = null;
  for (const place of places) {
    if (!place.position || place.approximate || !place.station) continue;
    if (!nearest || place.station.distanceM < nearest.distanceM) nearest = place.station;
  }
  return nearest && { ...splitStationName(nearest.name), distanceM: nearest.distanceM };
}

/** 이 주소의 역. 대략적인 위치면 거리가 틀릴 수 있어 null */
export const ownStation = (place: MapPlace) => nearestStation([place]);
