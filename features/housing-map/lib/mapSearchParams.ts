import { HousingTenure } from '../../../entities/housing-notices/model/housingDetail.ts';
import { MyhomeKind } from '../../../entities/housing-notices/model/types.ts';
import { MapNoticeStatus } from '../model/types.ts';
import type { MapListNotice } from '../model/types.ts';

export type MapFilters = {
  /** '시도' 또는 '시도|시군구' */
  regions: string[];
  /** 전세·월세·분양 */
  tenures: HousingTenure[];
  statuses: MapNoticeStatus[];
  /** 전용면적(㎡) */
  areaMin: number | null;
  areaMax: number | null;
  /** 분양가 구간, 원 단위. 고르면 분양 공고만 남는다. */
  priceMin: number | null;
  priceMax: number | null;
  conditions: boolean;
};

/** place는 고른 단지의 순번. 공고만 골랐으면 null */
export type MapSelection = { notice: string | null; place: number | null };

export const emptyMapFilters: MapFilters = {
  regions: [],
  tenures: [],
  statuses: [],
  areaMin: null,
  areaMax: null,
  priceMin: null,
  priceMax: null,
  conditions: false,
};

/** `conditions` 쿼리에서 '내 조건으로 보기'가 켜진 값 */
const MAP_CONDITIONS_ON = 'on';

const REGION = /^[가-힣]{2,30}(?:[|][가-힣]{1,30})?$/;
const tenures: string[] = Object.values(HousingTenure);
/** 예전 주소의 `kind`(임대·분양)를 거래 유형으로 읽는다. */
const legacyKinds: Record<string, HousingTenure[]> = {
  [MyhomeKind.RENT]: [HousingTenure.JEONSE, HousingTenure.MONTHLY],
  [MyhomeKind.SALE]: [HousingTenure.SALE],
};
const statuses: string[] = Object.values(MapNoticeStatus);

function list<T extends string>(raw: string | null, valid: (value: string) => boolean): T[] {
  if (!raw) return [];
  return [...new Set(raw.split(',').filter(valid))] as T[];
}

function number(raw: string | undefined): number | null {
  if (!raw || !/^\d+(?:\.\d+)?$/.test(raw)) return null;
  const value = Number(raw);
  return Number.isFinite(value) ? value : null;
}

function integer(raw: string | null): number | null {
  if (!raw || !/^\d{1,15}$/.test(raw)) return null;
  return Number(raw);
}

/** 'min-max'. 한쪽은 비워도 되고, 거꾸로면 둘 다 버린다. */
function range(
  raw: string | null,
  parse: (value: string) => number | null,
): [number | null, number | null] {
  const [min = '', max = ''] = (raw ?? '').split('-');
  const low = parse(min);
  const high = parse(max);
  return low !== null && high !== null && low > high ? [null, null] : [low, high];
}

/** 주소의 검색 파라미터에서 필터와 선택을 읽는다. 모르는 값은 버린다. */
export function mapSearchParams(source: { get(key: string): string | null }): {
  filters: MapFilters;
  selection: MapSelection;
} {
  const [areaMin, areaMax] = range(source.get('area'), number);
  const [priceMin, priceMax] = range(source.get('price'), integer);
  const notice = source.get('notice');
  const place = integer(source.get('place'));
  return {
    filters: {
      regions: list(source.get('region'), (value) => REGION.test(value)),
      tenures:
        source.get('tenure') !== null
          ? list<HousingTenure>(source.get('tenure'), (value) => tenures.includes(value))
          : [
              ...new Set(
                list(source.get('kind'), (value) => value in legacyKinds).flatMap(
                  (kind) => legacyKinds[kind],
                ),
              ),
            ],
      statuses: list<MapNoticeStatus>(source.get('status'), (value) => statuses.includes(value)),
      areaMin,
      areaMax,
      priceMin,
      priceMax,
      conditions: source.get('conditions') === MAP_CONDITIONS_ON,
    },
    selection: {
      notice: notice ? notice : null,
      place,
    },
  };
}

/** 조건을 모를 때 '내 조건으로 보기'를 켜 두면 공고가 이유 없이 모두 사라지므로 끈 것으로 본다. */
export function usableMapFilters(filters: MapFilters, canFilterConditions: boolean): MapFilters {
  return { ...filters, conditions: filters.conditions && canFilterConditions };
}

/** 기본값은 쓰지 않는다. */
export function toMapSearch(filters: MapFilters, selection: MapSelection): URLSearchParams {
  const result = new URLSearchParams();
  if (filters.regions.length) result.set('region', filters.regions.join(','));
  if (filters.tenures.length) result.set('tenure', filters.tenures.join(','));
  if (filters.statuses.length) result.set('status', filters.statuses.join(','));
  if (filters.areaMin !== null || filters.areaMax !== null) {
    result.set('area', `${filters.areaMin ?? ''}-${filters.areaMax ?? ''}`);
  }
  if (filters.priceMin !== null || filters.priceMax !== null) {
    result.set('price', `${filters.priceMin ?? ''}-${filters.priceMax ?? ''}`);
  }
  if (filters.conditions) result.set('conditions', MAP_CONDITIONS_ON);
  if (selection.notice) {
    result.set('notice', selection.notice);
    if (selection.place !== null) result.set('place', String(selection.place));
  }
  return result;
}

/** 없는 공고면 null, 없는 주소 순번이면 고르지 않은 것으로 본다. */
export function resolveSelection<T extends Pick<MapListNotice, 'key'> & { places: unknown[] }>(
  notices: T[],
  selection: MapSelection,
): { notice: T; place: number | null } | null {
  const notice = notices.find(({ key }) => key === selection.notice);
  if (!notice) return null;
  const { place } = selection;
  return { notice, place: place !== null && notice.places[place] ? place : null };
}
