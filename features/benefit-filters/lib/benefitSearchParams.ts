import { BenefitAudience, BenefitCategory } from '../../../entities/benefits/model/types.ts';
import {
  type BenefitFilters,
  BenefitSort,
  defaultBenefitFilters,
  MarriageFilter,
} from '../model/types.ts';

const OFF = 'off';
const SHOW = 'show';

/** 목록의 내용이나 순서를 바꾸는 주소 값 */
export const benefitViewKeys = [
  'q',
  'audience',
  'region',
  'status',
  'broad',
  'stale',
  'category',
  'sort',
];

function pick<T extends string>(options: Record<string, T>, value: string | null) {
  return Object.values(options).find((option) => option === value);
}

/** 주소에서 필터를 읽는다. 모르는 값은 기본값으로 둔다. */
export function readBenefitFilters(
  source: { get: (key: string) => string | null },
  regions: Record<string, string[]>,
): BenefitFilters {
  const [province = '', district = ''] = (source.get('region') ?? '').split('|');
  const sido = Object.hasOwn(regions, province) ? province : '';
  const categories = (source.get('category') ?? '')
    .split(',')
    .flatMap((value) => pick(BenefitCategory, value) ?? []);
  return {
    ...defaultBenefitFilters,
    audience: pick(BenefitAudience, source.get('audience')) ?? null,
    sido,
    sigungu: sido && regions[sido].includes(district) ? district : '',
    status: pick(MarriageFilter, source.get('status')) ?? MarriageFilter.ANY,
    includeBroad: source.get('broad') !== OFF,
    hideStale: source.get('stale') !== SHOW,
    categories: new Set(categories),
    sort: pick(BenefitSort, source.get('sort')) ?? BenefitSort.PRIORITY,
  };
}

/**
 * 지금 주소에 필터를 반영한다. 기본값은 적지 않는다.
 * 나이·혼인 경과 년수·주택 보유는 개인 사정이라 공유하는 주소에 남기지 않는다.
 */
export function writeBenefitFilters(current: URLSearchParams, filters: BenefitFilters) {
  const { audience, sido, sigungu, status, includeBroad, hideStale, categories, sort } = filters;
  const values: Record<string, string> = {
    audience: audience ?? '',
    region: [sido, sigungu].filter(Boolean).join('|'),
    status: status === MarriageFilter.ANY ? '' : status,
    broad: includeBroad ? '' : OFF,
    stale: hideStale ? '' : SHOW,
    category: [...categories].join(','),
    sort: sort === BenefitSort.PRIORITY ? '' : sort,
  };
  const next = new URLSearchParams(current);
  for (const [key, value] of Object.entries(values)) {
    if (value) next.set(key, value);
    else next.delete(key);
  }
  return next;
}
