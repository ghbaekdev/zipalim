import { HousingKindGroup } from '../../../entities/housing-notices/lib/housingKindGroup.ts';
import { ApplicationStatus } from '../../../entities/housing-notices/model/applicationStatus.ts';
import {
  HousingTarget,
  HousingTenure,
} from '../../../entities/housing-notices/model/housingDetail.ts';
import { parseSearchQuery } from '../../../shared/lib/parseSearchQuery.ts';

export const HousingSort = { LATEST: 'latest', DEADLINE: 'deadline' } as const;
export const CONDITIONS_ON = 'on';

/** 목록에는 접수 중·예정 공고만 나온다. */
export const housingStatuses: string[] = [
  ApplicationStatus.OPEN,
  ApplicationStatus.UPCOMING,
  ApplicationStatus.UNKNOWN,
];

/** 분양은 분양 목록에 따로 있다. */
export const rentalTenures: string[] = [HousingTenure.MONTHLY, HousingTenure.JEONSE];

const saleKinds: string[] = [HousingKindGroup.PUBLIC_SALE, HousingKindGroup.PRIVATE_SALE];
export const rentalKinds: string[] = Object.values(HousingKindGroup).filter(
  (group) => !saleKinds.includes(group),
);

const REGION = /^[가-힣]{2,30}(?:[|][가-힣]{1,30})?$/;

/** 쉼표로 이은 '시도' 또는 '시도|시군구'. 모르는 값과 겹친 값은 버린다. */
export function housingRegions(source: { get: (key: string) => string | null }) {
  const values = (source.get('region') ?? '').split(',');
  return [...new Set(values.filter((value) => REGION.test(value)))];
}

const allowed = {
  type: (value: string) => rentalKinds.includes(value),
  tenure: (value: string) => rentalTenures.includes(value),
  target: (value: string) => (Object.values(HousingTarget) as string[]).includes(value),
  status: (value: string) => housingStatuses.includes(value),
  sort: (value: string) => value === HousingSort.DEADLINE,
  conditions: (value: string) => value === CONDITIONS_ON,
};
export type HousingViewKey = keyof typeof allowed | 'region';
/** 목록의 내용이나 순서를 바꾸는 주소 값 */
export const housingViewKeys = ['q', 'region', ...Object.keys(allowed)];

/** 목록 화면의 상태로 쓰는 값만 남긴다. 모르는 키와 값은 버린다. */
export function housingSearchParams(source: { get: (key: string) => string | null }) {
  const result = new URLSearchParams();
  const q = parseSearchQuery(source.get('q') ?? undefined);
  if (q) result.set('q', q);
  const regions = housingRegions(source);
  if (regions.length) result.set('region', regions.join(','));
  for (const key of Object.keys(allowed) as (keyof typeof allowed)[]) {
    const value = source.get(key);
    if (value && allowed[key](value)) result.set(key, value);
  }
  return result;
}

export function housingConditionPath(params: URLSearchParams) {
  const filters = housingSearchParams(params);
  filters.set('from', 'housing');
  return `/my-page/conditions?${filters}`;
}
