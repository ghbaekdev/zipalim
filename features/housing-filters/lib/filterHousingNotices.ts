import type { HousingNoticeSummary } from '@/entities/housing-notices/model/housingNotice';

import { housingKindGroup } from '../../../entities/housing-notices/lib/housingKindGroup.ts';
import { AssessmentStatus } from '../../../entities/housing-notices/model/housingNotice.ts';
import { HousingSort } from './housingSearchParams.ts';

/** 빈 문자열은 거르지 않는다는 뜻이다. */
type Filters = {
  query: string;
  /** '시도' 또는 '시도|시군구'. 비어 있으면 모든 지역 */
  regions: string[];
  /** 주택 유형 묶음(`HousingKindGroup`) */
  type: string;
  tenure: string;
  target: string;
  status: string;
  sort: string;
  hideIneligible: boolean;
};

/** 고른 지역 중 하나에라도 있는 공고인지. 고른 지역이 없으면 모두 남긴다. */
export function inRegions(regions: string[], selected: string[]) {
  if (!selected.length) return true;
  return selected.some((value) => {
    // 시·군·구를 모르는 공고는 그 시·도의 어느 시·군·구를 골라도 남긴다.
    const [province] = value.split('|');
    return regions.some(
      (region) =>
        region === value ||
        region === province ||
        (value === province && region.startsWith(`${province}|`)),
    );
  });
}

/** 띄어 쓴 검색어가 순서와 상관없이 모두 들어 있는지 */
function hasEveryTerm(fields: string[], terms: string[]) {
  const text = fields.join(' ').replaceAll('|', ' ').toLocaleLowerCase('ko');
  return terms.every((term) => text.includes(term));
}

/** 조건에 맞는 공고와, 다른 조건은 맞지만 부적합이라 숨긴 건수 */
export function filterHousingNotices(notices: HousingNoticeSummary[], filters: Filters) {
  const terms = filters.query.toLocaleLowerCase('ko').split(/\s+/).filter(Boolean);
  const matched = notices.filter(
    (notice) =>
      inRegions(notice.regions, filters.regions) &&
      (!filters.type || housingKindGroup(notice) === filters.type) &&
      (!filters.tenure || notice.tenure === filters.tenure) &&
      (!filters.target || notice.targetGroups.some((target) => target === filters.target)) &&
      (!filters.status || notice.applicationStatus === filters.status) &&
      hasEveryTerm([notice.title, notice.supplier, notice.supplyType, ...notice.regions], terms),
  );
  const visible = filters.hideIneligible
    ? matched.filter(({ assessment }) => assessment?.status !== AssessmentStatus.INELIGIBLE)
    : matched;
  return {
    visible: visible.toSorted((a, b) =>
      filters.sort === HousingSort.DEADLINE
        ? (a.closesAt ?? Infinity) - (b.closesAt ?? Infinity) || 0
        : (b.announceDate ?? '').localeCompare(a.announceDate ?? ''),
    ),
    hidden: matched.length - visible.length,
  };
}
