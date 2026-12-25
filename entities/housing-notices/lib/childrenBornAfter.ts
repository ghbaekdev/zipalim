import type { HouseholdProfile } from '../../household-profiles/model/types';

type Conditions = HouseholdProfile['housing_conditions'];

/** 이 날짜 뒤에 태어난 자녀 수의 범위. 태어난 달만 알아 경계에 걸치면 최댓값에만 센다. */
export function countBornAfter(conditions: Conditions, since: string) {
  const births = (conditions?.children ?? []).map(({ bornOn }) => {
    if (!bornOn || (bornOn.length === 7 && bornOn === since.slice(0, 7))) return null;
    return bornOn > since;
  });
  return {
    min: births.filter((isAfter) => isAfter).length,
    max: births.filter((isAfter) => isAfter !== false).length,
  };
}

/** 태아까지 세어 `count`명 이상인지. 답하지 않았거나 경계면 null */
export function hasChildrenAfter(conditions: Conditions, since: string, count: number) {
  const { min, max } = countBornAfter(conditions, since);
  if (min + (conditions?.pregnant ? 1 : 0) >= count) return true;
  const isUnknown = !conditions?.children || conditions.pregnant == null;
  return isUnknown || max + (conditions.pregnant ? 1 : 0) >= count ? null : false;
}
