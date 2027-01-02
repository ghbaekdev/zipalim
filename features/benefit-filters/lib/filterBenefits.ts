import { audienceRelevance } from '../../../entities/benefits/lib/benefitAudience.ts';
import type { BenefitSummary } from '../../../entities/benefits/model/types';
import { BenefitCategory, BenefitRelevance } from '../../../entities/benefits/model/types.ts';
import type { BenefitFilters } from '../model/types';
import { BenefitSort, MarriageFilter } from '../model/types.ts';

/** 집을 구하는 사람이 먼저 찾는 분야부터 */
const CATEGORY_PRIORITY: Record<BenefitCategory, number> = {
  [BenefitCategory.HOUSING_LOAN]: 0,
  [BenefitCategory.HOUSING_RENT]: 0,
  [BenefitCategory.HOUSING_PURCHASE]: 0,
  [BenefitCategory.HOUSING_SUPPLY]: 0,
  [BenefitCategory.MARRIAGE_GRANT]: 1,
  [BenefitCategory.WEDDING]: 1,
  [BenefitCategory.HEALTH_CHECKUP]: 1,
  [BenefitCategory.FERTILITY]: 1,
  [BenefitCategory.CHILDBIRTH_PARENTING]: 1,
  [BenefitCategory.LIVING_COST]: 2,
  [BenefitCategory.ASSET_BUILDING]: 2,
  [BenefitCategory.TAX]: 2,
  [BenefitCategory.EMPLOYMENT]: 3,
  [BenefitCategory.OTHER]: 3,
};

/** 시·군·구별 자체 사업 수. 키는 `시도|시군구` */
export function countLocalBenefits(benefits: BenefitSummary[]) {
  const localCount: Record<string, number> = {};
  for (const benefit of benefits) {
    if (
      benefit.sido &&
      benefit.sigungu &&
      audienceRelevance(benefit, null) !== BenefitRelevance.INCIDENTAL
    ) {
      const key = `${benefit.sido}|${benefit.sigungu}`;
      localCount[key] = (localCount[key] ?? 0) + 1;
    }
  }
  return localCount;
}

/** 지원 분야를 빼고 걸렀을 때 남는 혜택 */
function matchBenefits(benefits: BenefitSummary[], filters: BenefitFilters, query: string) {
  const { audience, sido, sigungu, status, ownsHome, includeBroad, hideStale } = filters;
  const y = filters.years === '' ? null : Number(filters.years);
  const a = filters.age === '' ? null : Number(filters.age);
  const term = query.trim().toLocaleLowerCase();
  return benefits.filter((b) => {
    if (![b.name, b.sido, b.sigungu].filter(Boolean).join(' ').toLocaleLowerCase().includes(term))
      return false;
    const relevance = audienceRelevance(b, audience);
    if (relevance === null || relevance === BenefitRelevance.INCIDENTAL) return false;
    if (!includeBroad && relevance !== BenefitRelevance.CORE) return false;
    if (hideStale && b.stale_suspect) return false;
    // 지역: 전국 사업 + 선택 광역 사업 + (시군구를 고르면) 그 시군구 사업만. 광역만 고르면 그 안의 시군구 사업도 모두 보인다
    if (sido && b.sido && b.sido !== sido) return false;
    if (sigungu && b.sigungu && b.sigungu !== sigungu) return false;
    if (status === MarriageFilter.PROSPECTIVE && !b.prospective_allowed) return false;
    if (
      status === MarriageFilter.MARRIED &&
      y !== null &&
      b.marriage_max_years !== null &&
      y > b.marriage_max_years
    )
      return false;
    if (
      a !== null &&
      ((b.age_min !== null && a < b.age_min) || (b.age_max !== null && a > b.age_max))
    )
      return false;
    if (ownsHome && b.homeless_required) return false;
    return true;
  });
}

/**
 * 조건에 맞는 혜택(고른 정렬 순)과 지원 분야별 건수.
 * 분야 건수는 분야 선택 전 결과로 세고, 고른 분야는 건수가 0이어도 선택지에 남긴다.
 */
export function filterBenefits(benefits: BenefitSummary[], filters: BenefitFilters, query: string) {
  const { categories, sort } = filters;
  const base = matchBenefits(benefits, filters, query);
  const shown = base
    .filter((b) => categories.size === 0 || categories.has(b.category))
    .sort(
      (x, y) =>
        (sort === BenefitSort.PRIORITY
          ? CATEGORY_PRIORITY[x.category] - CATEGORY_PRIORITY[y.category]
          : 0) || (y.amount_max_krw ?? -1) - (x.amount_max_krw ?? -1),
    );
  const counts = new Map<BenefitCategory, number>();
  for (const benefit of base) counts.set(benefit.category, (counts.get(benefit.category) ?? 0) + 1);
  const categoryOptions = Array.from(new Set([...counts.keys(), ...categories])).sort(
    (left, right) => (counts.get(right) ?? 0) - (counts.get(left) ?? 0),
  );
  return { shown, counts, categoryOptions };
}

/** 펼침 영역에서 기본값과 다른 조건 수 */
export function countDetailFilters(filters: BenefitFilters) {
  return [
    filters.years && filters.status === MarriageFilter.MARRIED,
    filters.age,
    filters.ownsHome,
    !filters.includeBroad,
    !filters.hideStale,
    filters.categories.size,
    filters.audience,
  ].filter(Boolean).length;
}
