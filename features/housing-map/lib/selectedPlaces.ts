import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import type { MapListNotice, MapPlace } from '../model/types.ts';
import { filterMapNotices } from './filterMapNotices.ts';
import { emptyMapFilters } from './mapSearchParams.ts';
import type { MapFilters } from './mapSearchParams.ts';
import { hasUnits, unitCount, unitsOf } from './pinText.ts';

export const PlaceSort = { DEPOSIT: 'deposit', RENT: 'rent', STATION: 'station' } as const;
export type PlaceSort = (typeof PlaceSort)[keyof typeof PlaceSort];

/**
 * 고른 공고에서 목록과 핀으로 보여줄 단지의 순번. 묶음 안에서 면적·분양가 필터에 맞는 집만 남긴다.
 * 맞는 집이 하나도 없으면(주소로 바로 열었을 때 등) 단지가 사라지지 않게 묶음을 모두 보여준다.
 * 위치를 모르는 단지도 목록에 있어야 하므로 필터를 고르지 않았으면 함께 돌려준다.
 */
export function selectedPlaces(notice: MapListNotice, showsAll: boolean, filters: MapFilters) {
  const group =
    showsAll || !notice.group ? notice.places.map((_, index) => index) : notice.group.places;
  const { areaMin, areaMax, priceMin, priceMax } = filters;
  if ([areaMin, areaMax, priceMin, priceMax].every((value) => value === null)) return group;
  // 단지에서 고른 유형의 집만 남기고 필터를 본다. 접수 상태나 지역은 이미 고른 공고라 보지 않는다.
  const types = showsAll ? null : (notice.group?.types ?? null);
  const own = {
    ...notice,
    places: notice.places.map((place) =>
      hasUnits(place) ? { ...place, units: unitsOf(place, types) } : place,
    ),
  };
  const unitFilters = {
    ...emptyMapFilters,
    statuses: [notice.status],
    areaMin,
    areaMax,
    priceMin,
    priceMax,
  };
  const matching = filterMapNotices([own], unitFilters, null)[0]?.places ?? [];
  const kept = group.filter((index) => matching.includes(index));
  return kept.length ? kept : group;
}

const LAST = Number.MAX_SAFE_INTEGER;

/** 단지에서 가장 낮은 값. 모르면 맨 뒤 */
function sortValue(notice: MapListNotice, index: number, types: string[] | null, sort: PlaceSort) {
  const place = notice.places[index];
  if (sort === PlaceSort.STATION) return place.station?.distanceM ?? LAST;
  const key =
    notice.kind === MyhomeKind.SALE
      ? 'salePriceKrw'
      : sort === PlaceSort.RENT
        ? 'monthlyRentKrw'
        : 'depositKrw';
  if (!hasUnits(place)) return LAST;
  const known = unitsOf(place, types).flatMap((unit) => unit[key] ?? []);
  return known.length ? Math.min(...known) : LAST;
}

/** 단지의 순번을 고른 순서로. 값이 같으면 공고에 적힌 순서다. */
export const sortPlaces = (
  notice: MapListNotice,
  places: number[],
  types: string[] | null,
  sort: PlaceSort,
) =>
  places.toSorted(
    (a, b) => sortValue(notice, a, types, sort) - sortValue(notice, b, types, sort) || a - b,
  );

export type PlaceRow = {
  key: string;
  /** '43A'. 같은 주택형이 여러 번 나오면 '43A · 신혼부부' */
  name: string;
  exclusiveAreaM2: number | null;
  supplyAreaM2: number | null;
  count: number | null;
  depositKrw: number | null;
  monthlyRentKrw: number | null;
  salePriceKrw: number | null;
};

/** 단지 카드의 줄. 모든 값이 같은 줄은 호수를 더해 합친다. 하나라도 호수를 모르면 null */
export function placeRows(place: Pick<MapPlace, 'units'>, types: string[] | null) {
  const units = unitsOf(place, types);
  const merged = Map.groupBy(units, (unit) => JSON.stringify({ ...unit, count: null }));
  const rows = [...merged].map(([key, same]) => ({
    ...same[0],
    key,
    count: same.some(({ count }) => count === null) ? null : unitCount(same),
  }));
  return rows.map(({ supplyType, houseType, ...row }): PlaceRow => {
    const twins = rows.filter((other) => other.houseType === houseType);
    const repeated = new Set(twins.map((other) => other.supplyType)).size > 1;
    return { ...row, name: repeated ? `${houseType} · ${supplyType}` : houseType };
  });
}
