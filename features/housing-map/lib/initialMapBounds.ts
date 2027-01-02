import { matchNoticeRegions } from '../../../entities/housing-notices/lib/matchNoticeRegions.ts';
import type { Bounds } from '../../../shared/lib/geo/bounds.ts';
import type { MapListNotice } from '../model/types.ts';
import { filterMapNotices } from './filterMapNotices.ts';
import { placesBounds } from './mapBounds.ts';
import { type MapFilters, type MapSelection, resolveSelection } from './mapSearchParams.ts';

/** 처음 열 때 보여줄 곳이 없으면 서울 전역 */
export const SEOUL_BOUNDS: Bounds = { south: 37.41, west: 126.76, north: 37.71, east: 127.19 };

/**
 * 처음 보여줄 범위: 고른 공고의 주소들 → 지역 필터에 맞는 공고 주소들 → 내 조건의 희망 지역에 있고 필터에 맞는
 * 공고 주소들 → 서울 전역.
 * 필터가 숨기는 공고(기본으로 숨기는 접수 종료 등)로는 맞추지 않는다.
 */
export function initialMapBounds(
  notices: MapListNotice[],
  selection: MapSelection,
  desiredRegions: string[],
  filters: MapFilters,
): Bounds {
  const selected = resolveSelection(notices, selection);
  if (selected) {
    const { notice, place } = selected;
    const own = notice.group?.places;
    const grouped = own && (place === null || own.includes(place));
    const places = grouped ? own.map((index) => notice.places[index]) : notice.places;
    return placesBounds(places) ?? placesBounds(notice.places) ?? SEOUL_BOUNDS;
  }
  const byFilter = filters.regions.length > 0;
  if (byFilter || desiredRegions.length) {
    const desired = filterMapNotices(notices, filters, null).filter(
      ({ notice }) =>
        byFilter || matchNoticeRegions(desiredRegions, notice.regions).matched.length > 0,
    );
    const bounds = placesBounds(
      desired.flatMap(({ notice, places }) => places.map((index) => notice.places[index])),
    );
    if (bounds) return bounds;
  }
  return SEOUL_BOUNDS;
}
