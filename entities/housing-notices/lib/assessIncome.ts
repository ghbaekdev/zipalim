import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile } from '../../household-profiles/model/types';
import type { HousingFacts } from '../model/housingDetail';
import { HousingTarget } from '../model/housingDetail.ts';
import type { MissingCondition } from '../model/housingNotice';
import { inTarget, isNewlywed, missingForTarget } from './assessHousehold.ts';
import type { Result } from './assessmentResult';
import {
  ELIGIBLE,
  eligible,
  hasNoRequirement,
  ineligible,
  isWelfareExemption,
  mayBeExempt,
  UNKNOWN,
  unknown,
} from './assessmentResult.ts';
import { coverSmallHouseholds } from './coverSmallHouseholds.ts';
import { formatKrw, formatManwon } from './formatHousingFacts.ts';
import type { InGroup } from './incomeTierGroup';
import { isOpenTo, namedTargets, sharedHousingName, withPlainDots } from './incomeTierGroup.ts';
import type { IncomeTier as ListedTier } from './incomeTierLabel';
import {
  areaOf,
  excludesSize,
  hasCompleteSegment,
  hasOtherCondition,
  isDualTier,
  isMadeForOtherSize,
  isMySizeTier,
  isNonDualTier,
  mayCoverMyIncomes,
  mayHideCondition,
  namesMySize,
  replaces,
  splitByArea,
} from './incomeTierLabel.ts';

/** `isOpen`은 이 구간이 확실히 우리 가구에도 열려 있는지. 아니면 비교에는 남기고 적합의 근거로만 쓰지 않는다. */
type IncomeTier = ListedTier & { isOpen: boolean };

function withGroups(tiers: ListedTier[], inGroup: InGroup): IncomeTier[] {
  const limited = tiers.filter((tier) => tier.monthlyLimitKrwByHouseholdSize);
  const noticeName = sharedHousingName(limited.map(({ label }) => label));
  return tiers.map((tier) => ({ ...tier, isOpen: isOpenTo(tier.label, inGroup, noticeName) }));
}

/** 특별공급에만 소득 기준이 있고 일반공급에는 없는 공고인지. 면적이나 다른 유형을 함께 적었으면 아니다. */
function hasOpenSupply(tiers: ListedTier[]) {
  const isBlankGeneral = ({ label, monthlyLimitKrwByHouseholdSize: limits }: ListedTier) =>
    !limits && /^기준 없음\((?:일반|일반공급)\)$/.test(label);
  const limited = tiers.filter((tier) => tier.monthlyLimitKrwByHouseholdSize);
  return (
    tiers.some(isBlankGeneral) &&
    limited.length > 0 &&
    limited.every(({ label }) => label.includes('특별공급') && !label.startsWith('일반공급'))
  );
}

function incomeRequirement(
  { label, limit }: { label: string; limit: number },
  size: number,
  profile: HouseholdProfile,
) {
  const area = areaOf(label);
  const amount = `월 ${formatManwon(limit)} 이하`;
  if (area) return `${area.name} · ${amount}`;
  const isOneIncome = profile.housing_conditions?.dualIncome === false;
  return label.includes('맞벌이') && !isNonDualTier(label) && !isOneIncome
    ? `맞벌이 ${size}인 ${amount}`
    : amount;
}

export function assessIncome(
  facts: HousingFacts,
  saved: HouseholdProfile,
  asOf: string,
): Result | null {
  // 배점 구간은 점수를 매기는 기준이라 신청 요건이 아니다.
  const listed = coverSmallHouseholds(facts)
    .filter(({ label }) => !label.includes('배점'))
    .map((tier) => ({ ...tier, label: withPlainDots(tier.label) }));
  if (
    hasNoRequirement(
      listed,
      (tier) =>
        tier.percent === null && tier.basis === null && !tier.monthlyLimitKrwByHouseholdSize,
    )
  )
    return null;
  const tiers = listed.filter(
    (tier) => tier.monthlyLimitKrwByHouseholdSize || !isWelfareExemption(tier.label),
  );
  if (!tiers.length) return unknown('소득 기준을 공고에서 확인해 주세요');
  // 부부인데 1인으로 저장했으면 서로 맞지 않아 가구원 수를 답하지 않은 것으로 본다.
  const isSizeWrong = saved.household_size === 1 && hasPartner(saved.marriage_status);
  const profile = isSizeWrong ? { ...saved, household_size: null } : saved;
  const income = profile.housing_conditions?.assessedHouseholdIncomeKrw ?? null;
  const size = profile.household_size;
  const mine = income === null ? undefined : `월 ${formatManwon(income)}`;
  const inGroup: InGroup = (target) =>
    target === HousingTarget.NEWLYWED
      ? isNewlywed(facts, profile, asOf)
      : inTarget(target, facts, profile, asOf);
  const grouped = withGroups(tiers, inGroup);
  const result =
    income === null || size === null ? null : judgeIncome(grouped, income, size, profile);
  if (result?.status !== ELIGIBLE && hasOpenSupply(tiers))
    return { ...eligible('일반공급은 소득 기준이 없어요'), mine };
  if (result && result.status !== UNKNOWN) return { ...result, mine };
  const missing = missingForIncome(tiers, profile, inGroup, (target) =>
    missingForTarget(target, facts, profile, asOf, false),
  );
  if (result) return { ...result, mine, ...(missing && { missing }) };
  const reason = !missing
    ? '소득 기준을 공고에서 확인해 주세요'
    : income === null
      ? '세대 소득을 저장하지 않았어요'
      : isSizeWrong
        ? '가구원 수를 다시 확인해 주세요'
        : '가구원 수를 저장하지 않았어요';
  const requirement = size === null ? undefined : highestIncome(grouped, size, profile);
  return { ...unknown(reason, missing), requirement, mine };
}

/** 답하면 소득 결과가 정해질 수 있는 조건. 어떻게 답해도 확인 필요면 undefined */
function missingForIncome(
  tiers: ListedTier[],
  profile: HouseholdProfile,
  inGroup: InGroup,
  missingForGroup: (target: HousingTarget) => MissingCondition | undefined,
): MissingCondition | undefined {
  const { household_size: size, marriage_status: status, housing_conditions: conditions } = profile;
  const income = conditions?.assessedHouseholdIncomeKrw ?? null;
  // 맞벌이는 배우자가 있을 때만 묻는다.
  const asksDual = conditions?.dualIncome == null && (status === null || hasPartner(status));
  // 부부에게 1인은 답이 될 수 없다.
  const sizes =
    size === null
      ? tiers
          .flatMap((tier) => Object.keys(tier.monthlyLimitKrwByHouseholdSize ?? {}).map(Number))
          .filter((people) => people > 1 || !hasPartner(status))
      : [size];
  const incomes = income === null ? [0, Number.MAX_SAFE_INTEGER] : [income];
  const settles = (view: IncomeTier[], dualIncome: boolean | null | undefined) =>
    sizes.some((people) =>
      incomes.some((amount) => {
        const answered = { ...profile, housing_conditions: { ...conditions, dualIncome } };
        return judgeIncome(view, amount, people, answered).status !== UNKNOWN;
      }),
    );
  const duals = [conditions?.dualIncome, ...(asksDual ? [true, false] : [])];
  const isSettled = (view: IncomeTier[]) => duals.some((dualIncome) => settles(view, dualIncome));
  const isSettledNow = isSettled(withGroups(tiers, inGroup));
  if (isSettledNow && income !== null && size !== null)
    return status === null ? 'marriage_status' : 'dualIncome';
  // 구간에 적힌 계층에 해당하는지 답하면 정해질 수도 있다.
  const named = new Set(tiers.flatMap(({ label }) => namedTargets(label)));
  // 하는 일은 부부에게 묻지 않는 조건이고, 혼자여도 다른 답으로 정해지면 묻지 않는다.
  const asksStudent = named.delete(HousingTarget.STUDENT) && !hasPartner(status);
  const targets = [...named, ...(asksStudent ? [HousingTarget.STUDENT] : [])];
  const group = isSettledNow
    ? undefined
    : targets.find(
        (target) =>
          inGroup(target) === null &&
          missingForGroup(target) &&
          isSettled(withGroups(tiers, (other) => other === target || inGroup(other))),
      );
  if (!isSettledNow && !group) return undefined;
  if (income === null) return 'assessedHouseholdIncomeKrw';
  return size === null ? 'household_size' : group && missingForGroup(group);
}

/** 면적별로 기준이 갈리면 면적마다 비교하고, 아니면 한 번에 비교한다. */
function judgeIncome(
  tiers: IncomeTier[],
  income: number,
  size: number,
  profile: HouseholdProfile,
): Result {
  const areas = splitByArea(tiers);
  const met = areas
    .map(({ name, tiers: areaTiers }) => ({
      name,
      result: compareIncome(areaTiers, income, size, profile),
    }))
    .filter(({ result }) => result.status === ELIGIBLE);
  // 맞는 면적이 없으면 나누지 않은 결과와 같다.
  if (!met.length) return compareIncome(tiers, income, size, profile);
  const result: Result =
    met.length === areas.length
      ? eligible('모든 면적의 소득 기준에 맞아요')
      : {
          ...eligible(`전용 ${met[0].name}의 소득 기준에 맞아요`),
          onlyArea: areaOf(met[0].name)?.limit,
        };
  const settled = met.flatMap(({ result }) =>
    result.comparison ? [{ ...result, limit: result.comparison.limit }] : [],
  );
  if (settled.length < met.length)
    return { ...result, requirement: highestIncome(tiers, size, profile) };
  const { requirement, comparison } = settled.reduce((lowest, result) =>
    result.limit < lowest.limit ? result : lowest,
  );
  return { ...result, requirement, comparison };
}

/** 가구원 수에 맞는 구간별 한도. 외벌이면 맞벌이 구간을, 맞벌이면 맞벌이가 아닌 구간을 뺀다. */
function incomeLimits(tiers: IncomeTier[], size: number, profile: HouseholdProfile) {
  const possible = tiers
    .filter(({ label }) => mayCoverMyIncomes(label, size, profile))
    .map((tier) => ({
      ...tier,
      limit: tier.monthlyLimitKrwByHouseholdSize?.[size],
      pregnantLimit: tier.monthlyLimitKrwByHouseholdSize?.[size + 1],
    }));
  // 내 가구원 수를 적은 구간이 있으면, 그 금액이 없는 같은 종류의 구간은 내 구간이 아니다.
  const named = possible.filter(
    ({ label, limit }) => limit !== undefined && namesMySize(label, size),
  );
  const applied = possible.filter(
    (tier) =>
      tier.limit !== undefined ||
      !tier.monthlyLimitKrwByHouseholdSize ||
      !(excludesSize(tier, size) || named.some((mine) => replaces(mine, tier))),
  );
  const known = applied.flatMap((tier) =>
    tier.limit === undefined ? [] : [{ ...tier, limit: tier.limit }],
  );
  return {
    known,
    allKnown: known.length > 0 && known.length === applied.length,
    // 태아를 세면 가구원 수가 달라져 위에서 뺀 구간도 내 구간일 수 있다.
    pregnantLimits: possible
      .filter((tier) => !excludesSize(tier, size + 1))
      .map(({ pregnantLimit }) => pregnantLimit),
  };
}

/** 적용 구간을 모를 때 쓰는 기준. 더 높은 한도가 있을 수 있으면 undefined */
function highestIncome(tiers: IncomeTier[], size: number, profile: HouseholdProfile) {
  const { known, allKnown } = incomeLimits(tiers, size, profile);
  if (!allKnown || profile.housing_conditions?.pregnant) return undefined;
  if (known.length === 1) return incomeRequirement(known[0], size, profile);
  return `최대 월 ${formatManwon(Math.max(...known.map(({ limit }) => limit)))}`;
}

function compareIncome(
  tiers: IncomeTier[],
  income: number,
  size: number,
  profile: HouseholdProfile,
): Result {
  const dualIncome = profile.housing_conditions?.dualIncome;
  const { known, allKnown, pregnantLimits } = incomeLimits(tiers, size, profile);
  if (!known.length) return unknown(`${size}인 가구의 소득 기준을 공고에서 확인해 주세요`);

  // 자녀·맞벌이처럼 해당 여부를 모르는 구간은 혼자서 적합의 근거가 되지 않는다.
  const certain = known.filter(({ label, percent, limit, isOpen }) => {
    if (!isOpen || mayHideCondition({ label, limit }, known)) return false;
    if (isMadeForOtherSize(label, size)) return false;
    if (isMySizeTier(label, size, dualIncome)) return true;
    if (hasCompleteSegment({ label, percent }, dualIncome)) return true;
    if (hasOtherCondition(label)) return false;
    if (isNonDualTier(label)) return dualIncome === false;
    return (dualIncome && isDualTier(label)) || !/맞벌이|배우자/.test(label);
  });
  const met =
    certain.find(({ limit }) => income <= limit) ??
    // 모든 구간에 맞아도 우리 가구에 열린 구간이 하나는 있어야 한다.
    (allKnown && known.every(({ limit }) => income <= limit)
      ? known.find(({ label, isOpen }) => isOpen && !(dualIncome === false && isDualTier(label)))
      : undefined);
  const describe = (limit: number) => `${size}인 기준 월 ${formatKrw(limit)} 이하`;
  const requirement = highestIncome(tiers, size, profile);
  if (met) {
    // 비교 숫자는 내게 적용되는 것이 확실한 구간에서만 고른다.
    const dual = certain.filter(({ label }) => isDualTier(label));
    const settled = (dual.length ? dual : certain).filter(({ limit }) => income <= limit);
    const mySize = settled.filter(({ label }) => isMySizeTier(label, size, dualIncome));
    const [lowest] = (mySize.length ? mySize : settled).sort((a, b) => a.limit - b.limit);
    return lowest
      ? {
          ...eligible(describe(lowest.limit)),
          requirement: incomeRequirement(lowest, size, profile),
          comparison: { value: income, limit: lowest.limit },
        }
      : { ...eligible(describe(met.limit)), requirement };
  }

  const highest = known.reduce((max, tier) => (tier.limit > max.limit ? tier : max));
  if (!allKnown || income <= highest.limit)
    return {
      ...unknown(`적용되는 소득 구간을 확인해 주세요 (최대 월 ${formatKrw(highest.limit)})`),
      requirement,
    };
  if (mayBeExempt(profile))
    return { ...unknown('소득 검증을 면제받는지 공고에서 확인해 주세요'), requirement };
  // 태아를 가구원으로 세면 한도가 올라간다. 부부가 임신 여부를 답하지 않았으면 먼저 묻는다.
  const pregnant =
    profile.housing_conditions?.pregnant ?? (hasPartner(profile.marriage_status) ? null : false);
  if (pregnant !== false && pregnantLimits.some((limit) => limit === undefined || income <= limit))
    return pregnant
      ? unknown('태아를 포함한 가구원 수로 확인해 주세요')
      : {
          ...unknown('임신 중이면 소득 기준이 올라가요. 임신 여부를 알려주세요', 'pregnant'),
          requirement,
        };
  return {
    ...ineligible(`${describe(highest.limit)}만 신청할 수 있어요`),
    requirement: incomeRequirement(highest, size, profile),
    comparison: { value: income, limit: highest.limit },
  };
}
