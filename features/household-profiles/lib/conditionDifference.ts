import type {
  HouseholdProfile,
  HousingConditions,
} from '@/entities/household-profiles/model/types';

import { type ConditionPatch, homeKeys } from './conditionDraft.ts';

function same(a: unknown, b: unknown) {
  return JSON.stringify(a) === JSON.stringify(b);
}

/** `to`에서 `from`과 답이 다른 항목만 남긴다. 두 조건을 나란히 놓고 고를 때 쓴다. */
export function conditionDifference(from: HouseholdProfile, to: HouseholdProfile): ConditionPatch {
  const { housing_conditions: toHousing, ...fields } = to;
  const patch: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(fields)) {
    if (!same(from[key as keyof typeof fields], value)) patch[key] = value;
  }
  const before: HousingConditions = from.housing_conditions ?? {};
  const after: HousingConditions = toHousing ?? {};
  const housing: Record<string, unknown> = {};
  for (const key of new Set([...Object.keys(before), ...Object.keys(after)])) {
    const name = key as keyof HousingConditions;
    if (!same(before[name], after[name])) housing[key] = after[name];
  }
  // 집 답은 두 값을 함께 봐야 뜻이 정해진다.
  if (homeKeys.some((key) => Object.hasOwn(housing, key)))
    for (const key of homeKeys) housing[key] = after[key];
  if (Object.keys(housing).length) patch.housing_conditions = housing;
  return patch as ConditionPatch;
}
