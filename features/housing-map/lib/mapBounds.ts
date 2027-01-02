import type { Bounds } from '../../../shared/lib/geo/bounds.ts';
import type { MapPlace } from '../model/types.ts';

/** 좌표가 있는 주소를 모두 담는 범위. 좌표가 없으면 null */
export function placesBounds(places: Pick<MapPlace, 'position'>[]): Bounds | null {
  let result: Bounds | null = null;
  for (const { position } of places) {
    if (!position) continue;
    result = result
      ? {
          south: Math.min(result.south, position.lat),
          west: Math.min(result.west, position.lng),
          north: Math.max(result.north, position.lat),
          east: Math.max(result.east, position.lng),
        }
      : { south: position.lat, west: position.lng, north: position.lat, east: position.lng };
  }
  return result;
}
