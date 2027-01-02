import type { MapPlace } from '../model/types';

export type StationLabel = {
  name: string;
  line: string | null;
  distanceM: number;
  /** 집이 여러 곳인 공고에서 이 역이 가까운 곳. 한 곳이면 없다. */
  placeName?: string;
};

/** 카카오 지하철역 이름 '남한산성입구역 8호선' → 역 이름과 노선. 노선이 없으면 null */
export function splitStationName(value: string): { name: string; line: string | null } {
  const [name = '', ...rest] = value.trim().split(/\s+/);
  return { name, line: rest.length ? rest.join(' ') : null };
}

type StationPlace = Pick<MapPlace, 'name' | 'address' | 'position' | 'approximate' | 'station'>;

/** 정확한 위치인 주소 가운데 역에 가장 가까운 곳의 역. 없으면 null */
export function nearestStation(places: StationPlace[]): StationLabel | null {
  let nearest: MapPlace['station'] = null;
  let nearestPlace: StationPlace | undefined;
  for (const place of places) {
    if (!place.position || place.approximate || !place.station) continue;
    if (!nearest || place.station.distanceM < nearest.distanceM) {
      nearest = place.station;
      nearestPlace = place;
    }
  }
  const isOneOfMany = new Set(places.map(({ address }) => address)).size > 1;
  return (
    nearest && {
      ...splitStationName(nearest.name),
      distanceM: nearest.distanceM,
      ...(isOneOfMany && nearestPlace?.name && { placeName: nearestPlace.name }),
    }
  );
}

/** 이 주소의 역. 대략적인 위치면 거리가 틀릴 수 있어 null */
export const ownStation = (place: StationPlace) => nearestStation([place]);
