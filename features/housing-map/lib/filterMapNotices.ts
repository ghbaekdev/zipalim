import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import { MatchTone } from '../../../entities/housing-notices/model/noticeMatch.ts';
import { inBounds } from '../../../shared/lib/geo/bounds.ts';
import type { Bounds } from '../../../shared/lib/geo/bounds.ts';
import type { MapHome, MapListNotice, MapListPlace } from '../model/types.ts';
import { MapNoticeStatus } from '../model/types.ts';
import type { MapFilters } from './mapSearchParams.ts';

function inRegion(own: string, selected: string) {
  // 시·군·구를 모르는 공고는 그 시·도의 어느 시·군·구를 골라도 남긴다. 임대 목록 필터와 같은 규칙.
  const [province] = selected.split('|');
  return (
    own === selected ||
    own === province ||
    (selected === province && own.startsWith(`${province}|`))
  );
}

/** 주택형을 받기 전에는 `homes`, 받은 뒤에는 `units`로 면적과 분양가를 본다. */
type FilterNotice = Pick<
  MapListNotice,
  'tenure' | 'status' | 'regions' | 'matchesConditions' | 'match'
> & { places: (Pick<MapListPlace, 'position'> & { homes?: MapHome[]; units?: MapHome[] })[] };

function matchesRegion(notice: FilterNotice, regions: string[]) {
  return regions.some((region) => notice.regions.some((own) => inRegion(own, region)));
}

function unitMatches(unit: MapHome, filters: MapFilters) {
  const { areaMin, areaMax, priceMin, priceMax } = filters;
  if (areaMin !== null || areaMax !== null) {
    const area = unit.exclusiveAreaM2;
    if (area === null) return false;
    if (areaMin !== null && area < areaMin) return false;
    if (areaMax !== null && area > areaMax) return false;
  }
  if (priceMin !== null || priceMax !== null) {
    // 층마다 분양가가 달라, 최저가와 최고가 사이가 고른 구간과 겹치면 맞는 집이다.
    const lowest = unit.minSalePriceKrw ?? unit.salePriceKrw;
    const highest = unit.salePriceKrw ?? lowest;
    if (lowest === null || highest === null) return false;
    if (priceMin !== null && highest < priceMin) return false;
    if (priceMax !== null && lowest > priceMax) return false;
  }
  return true;
}

/**
 * 필터에 맞는 공고와, 핀으로 보여줄 주소 순번(`notice.places`의 인덱스).
 * 접수 상태를 고르지 않으면 접수 종료 공고는 뺀다. 분양가를 고르면 분양 공고만 남는다.
 * 좌표가 없는 주소는 핀이 될 수 없으니 순번에 넣지 않는다. bounds가 null이면 범위는 보지 않는다.
 */
export function filterMapNotices<T extends FilterNotice>(
  notices: T[],
  filters: MapFilters,
  bounds: Bounds | null,
): { notice: T; places: number[] }[] {
  const priceFilter = filters.priceMin !== null || filters.priceMax !== null;
  const unitFilter = priceFilter || filters.areaMin !== null || filters.areaMax !== null;

  return notices.flatMap((notice) => {
    if (filters.tenures.length && !(notice.tenure && filters.tenures.includes(notice.tenure))) {
      return [];
    }
    if (filters.statuses.length && !filters.statuses.includes(notice.status)) return [];
    // 접수 상태를 고르지 않으면 접수 종료 공고는 숨긴다.
    if (!filters.statuses.length && notice.status === MapNoticeStatus.CLOSED) return [];
    if (filters.regions.length && !matchesRegion(notice, filters.regions)) return [];
    if (
      filters.conditions &&
      (!notice.matchesConditions || notice.match?.tone === MatchTone.BLOCKED)
    ) {
      return [];
    }
    if (priceFilter && notice.tenure !== HousingTenure.SALE) return [];

    const places = notice.places.flatMap(({ position, homes = [], units = homes }, index) => {
      if (!position) return [];
      if (bounds && !inBounds(position, bounds)) return [];
      if (unitFilter && !units.some((unit) => unitMatches(unit, filters))) return [];
      return [index];
    });
    return places.length ? [{ notice, places }] : [];
  });
}
