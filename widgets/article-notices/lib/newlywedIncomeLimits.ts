import type { HousingFacts, SupplyTrack } from '@/entities/housing-notices/model/housingDetail';

import { coverSmallHouseholds } from '../../../entities/housing-notices/lib/coverSmallHouseholds.ts';
import { joinsOtherGroup } from '../../../entities/housing-notices/lib/incomeTierGroup.ts';
import {
  hasOtherCondition,
  isDualTier,
} from '../../../entities/housing-notices/lib/incomeTierLabel.ts';
import type { IncomeTier } from '../../../entities/housing-notices/lib/incomeTierLabel.ts';
import {
  HousingTarget,
  TrackRequirement,
} from '../../../entities/housing-notices/model/housingDetail.ts';

/** 월 소득 한도(원). 단계나 면적에 따라 여럿이면 가장 낮은 한도와 높은 한도다. */
export type LimitRange = { min: number; max: number };

/** 신혼부부에게 소득 기준이 없는 공고. 값을 모르는 공고(null)와 구분한다. */
export const NO_INCOME_LIMIT = 'none';

export type NewlywedLimits = { single: LimitRange; dual: LimitRange } | typeof NO_INCOME_LIMIT;

/** 자녀가 없는 신혼부부 */
const HOUSEHOLD_SIZE = 2;

/** 신혼부부와 기준을 함께 쓰는 대상. 이 대상만 있으면 이름에 신혼부부가 없는 구간도 신혼부부의 것이다. */
const coupleTargets: HousingTarget[] = [
  HousingTarget.NEWLYWED,
  HousingTarget.ENGAGED,
  HousingTarget.NEWBORN,
  HousingTarget.SINGLE_PARENT,
  HousingTarget.LOW_INCOME,
  HousingTarget.OTHER,
];

type Facts = Pick<HousingFacts, 'tenure' | 'income' | 'targetGroups'>;
type Track = Pick<SupplyTrack, 'requiresAny' | 'incomeLabels'>;

function coupleTiers(income: IncomeTier[], targetGroups: HousingTarget[], tracks: Track[]) {
  const coupleTracks = tracks.filter(({ requiresAny }) =>
    requiresAny.includes(TrackRequirement.NEWLYWED),
  );
  const labels = new Set(coupleTracks.flatMap(({ incomeLabels }) => incomeLabels));
  if (labels.size) return income.filter(({ label }) => labels.has(label));
  const named = income.filter(({ label }) => label.includes('신혼'));
  if (named.length) return named;
  return targetGroups.every((target) => coupleTargets.includes(target)) ? income : [];
}

const limitOf = (tier: IncomeTier) => tier.monthlyLimitKrwByHouseholdSize?.[HOUSEHOLD_SIZE];

/** '130% 이하(2인 가구 등)'처럼 두 사람에게 맞춘 구간이 있으면 일반 구간의 금액은 쓰지 않는다. */
function rangeOf(tiers: IncomeTier[]): LimitRange | null {
  const forTwo = tiers.filter(({ label }) => /\(2인\s*가구\s*등\)/.test(label));
  const amounts = (forTwo.length ? forTwo : tiers).flatMap((tier) => limitOf(tier) ?? []);
  return amounts.length ? { min: Math.min(...amounts), max: Math.max(...amounts) } : null;
}

const isUnclearAddition = (label: string) =>
  label.includes('가산') && !/자녀|출산|출생/.test(label);

/** '신혼부부·맞벌이 신혼부부 3순위'처럼 맞벌이가 아닌 신혼부부도 함께 적은 구간 */
const joinsOneIncome = (label: string) =>
  joinsOtherGroup(label) && label.replace(/맞벌이\s*(?:예비)?신혼부부/g, '').includes('신혼');

/**
 * 자녀 없는 신혼부부(2인 가구)의 소득 한도. 한 사람만 소득이 있을 때와 맞벌이를 모두 알아야 돌려준다.
 * 구간 이름으로 맞벌이인지 알 수 없는 공고처럼 확실하지 않으면 null이다.
 */
export function newlywedIncomeLimits(
  { tenure, income, targetGroups }: Facts,
  tracks: Track[],
): NewlywedLimits | null {
  if (!targetGroups.includes(HousingTarget.NEWLYWED)) return null;
  const tiers = coupleTiers(coverSmallHouseholds({ tenure, income }), targetGroups, tracks);
  if (!tiers.length) return null;
  const hasNoRule = tiers.every(
    ({ percent, basis, monthlyLimitKrwByHouseholdSize }) =>
      percent === null && basis === null && !monthlyLimitKrwByHouseholdSize,
  );
  if (hasNoRule) return NO_INCOME_LIMIT;

  // 배점표의 구간은 점수를 매기는 기준이지 신청할 수 있는 한도가 아니다.
  const limits = tiers.filter(
    (tier) => limitOf(tier) !== undefined && !tier.label.includes('배점'),
  );
  // '맞벌이 신혼부부·예비신혼부부 가산 130%'는 맞벌이 한도인지 가산 조건인지 이름으로 알 수 없다.
  if (limits.some(({ label }) => isDualTier(label) && isUnclearAddition(label))) return null;

  const plain = limits.filter(({ label }) => !hasOtherCondition(label));
  const single = rangeOf(plain.filter(({ label }) => !isDualTier(label) || joinsOneIncome(label)));
  const dual = rangeOf(plain.filter(({ label }) => isDualTier(label)));
  // 맞벌이 한도는 외벌이보다 낮을 수 없다. 낮으면 구간 이름을 잘못 읽은 것이다.
  if (!single || !dual || dual.min < single.min || dual.max < single.max) return null;
  return { single, dual };
}
