import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile } from '../../household-profiles/model/types';
import type { HousingFacts } from '../model/housingDetail';
import type { MissingCondition } from '../model/housingNotice';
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
import { formatKrw, formatManwon } from './formatHousingFacts.ts';

type IncomeTier = HousingFacts['income'][number];

const isDualTier = (label: string) => /맞벌이|배우자.*소득|모두 소득/.test(label);
const isChildTier = (label: string) => /자녀|출생|출산|태아|한부모/.test(label);

/** 구간 이름에 하나만 적힌 면적 조건. '60㎡ 이하' */
function areaOf(label: string) {
  const areas = [...label.matchAll(/(\d+(?:\.\d+)?)\s*㎡\s*(이하|초과)/g)];
  return areas.length === 1 ? { size: areas[0][1], name: `${areas[0][1]}㎡ ${areas[0][2]}` } : null;
}

/** 면적 하나를 경계로 소득 기준이 갈리면 면적별 구간. 아니면 빈 목록 */
function splitByArea(tiers: IncomeTier[]) {
  const areas = tiers
    .filter((tier) => tier.monthlyLimitKrwByHouseholdSize)
    .map(({ label }) => areaOf(label));
  const names = [...new Set(areas.map((area) => area?.name))];
  if (new Set(areas.map((area) => area?.size)).size !== 1 || names.length !== 2) return [];
  // 금액 없이 다른 면적을 적은 구간이 있으면 두 면적이 전부가 아니다.
  if (tiers.some(({ label }) => label.includes('㎡') && !names.includes(areaOf(label)?.name)))
    return [];
  return names.flatMap((name) =>
    name
      ? [
          {
            name,
            // 금액도 면적도 없는 구간은 어느 면적에나 해당할 수 있다.
            tiers: tiers.filter(({ label }) => (areaOf(label)?.name ?? name) === name),
          },
        ]
      : [],
  );
}

function incomeRequirement({ label, limit }: { label: string; limit: number }, size: number) {
  const area = areaOf(label);
  const amount = `월 ${formatManwon(limit)} 이하`;
  if (area) return `${area.name} · ${amount}`;
  return label.includes('맞벌이') ? `맞벌이 ${size}인 ${amount}` : amount;
}

export function assessIncome(
  { income: listed }: HousingFacts,
  profile: HouseholdProfile,
): Result | null {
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
  const income = profile.housing_conditions?.assessedHouseholdIncomeKrw ?? null;
  const size = profile.household_size;
  const mine = income === null ? undefined : `월 ${formatManwon(income)}`;
  const missing = missingForIncome(tiers, profile);
  if (income === null || size === null) {
    const reason = !missing
      ? '소득 기준을 공고에서 확인해 주세요'
      : income === null
        ? '세대 소득을 저장하지 않았어요'
        : '가구원 수를 저장하지 않았어요';
    const requirement = size === null ? undefined : highestIncome(tiers, size, profile);
    return { ...unknown(reason, missing), requirement, mine };
  }
  const result = judgeIncome(tiers, income, size, profile);
  return { ...result, mine, ...(result.status === UNKNOWN && missing && { missing }) };
}

/** 답하면 소득 결과가 정해질 수 있는 조건. 어떻게 답해도 확인 필요면 undefined */
function missingForIncome(
  tiers: IncomeTier[],
  profile: HouseholdProfile,
): MissingCondition | undefined {
  const { household_size: size, marriage_status: status, housing_conditions: conditions } = profile;
  const income = conditions?.assessedHouseholdIncomeKrw ?? null;
  // 맞벌이는 배우자가 있을 때만 묻는다.
  const asksDual = conditions?.dualIncome == null && (status === null || hasPartner(status));
  const sizes =
    size === null
      ? tiers.flatMap((tier) => Object.keys(tier.monthlyLimitKrwByHouseholdSize ?? {}).map(Number))
      : [size];
  const incomes = income === null ? [0, Number.MAX_SAFE_INTEGER] : [income];
  const settles = (dualIncome: boolean | null | undefined) =>
    sizes.some((people) =>
      incomes.some((amount) => {
        const answered = { ...profile, housing_conditions: { ...conditions, dualIncome } };
        return judgeIncome(tiers, amount, people, answered).status !== UNKNOWN;
      }),
    );
  if (![conditions?.dualIncome, ...(asksDual ? [true, false] : [])].some(settles)) return undefined;
  if (income === null) return 'assessedHouseholdIncomeKrw';
  if (size === null) return 'household_size';
  if (!asksDual) return undefined;
  return status === null ? 'marriage_status' : 'dualIncome';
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
  const reason =
    met.length === areas.length
      ? '모든 면적의 소득 기준에 맞아요'
      : `전용 ${met[0].name}의 소득 기준에 맞아요`;
  const settled = met.flatMap(({ result }) =>
    result.comparison ? [{ ...result, limit: result.comparison.limit }] : [],
  );
  if (settled.length < met.length)
    return { ...eligible(reason), requirement: highestIncome(tiers, size, profile) };
  const { requirement, comparison } = settled.reduce((lowest, result) =>
    result.limit < lowest.limit ? result : lowest,
  );
  return { ...eligible(reason), requirement, comparison };
}

/** 가구원 수에 맞는 구간별 한도. 외벌이면 맞벌이 구간을 뺀다. */
function incomeLimits(tiers: IncomeTier[], size: number, profile: HouseholdProfile) {
  const applied = tiers
    .filter(({ label }) => profile.housing_conditions?.dualIncome !== false || !isDualTier(label))
    .map(({ label, monthlyLimitKrwByHouseholdSize: limits }) => ({
      label,
      limit: limits?.[size],
      pregnantLimit: limits?.[size + 1],
    }));
  const known = applied.flatMap((tier) =>
    tier.limit === undefined ? [] : [{ ...tier, limit: tier.limit }],
  );
  return { known, allKnown: known.length > 0 && known.length === applied.length };
}

/** 적용 구간을 모를 때 쓰는 기준. 더 높은 한도가 있을 수 있으면 undefined */
function highestIncome(tiers: IncomeTier[], size: number, profile: HouseholdProfile) {
  const { known, allKnown } = incomeLimits(tiers, size, profile);
  if (!allKnown || profile.housing_conditions?.pregnant) return undefined;
  if (known.length === 1) return incomeRequirement(known[0], size);
  return `최대 월 ${formatManwon(Math.max(...known.map(({ limit }) => limit)))}`;
}

function compareIncome(
  tiers: IncomeTier[],
  income: number,
  size: number,
  profile: HouseholdProfile,
): Result {
  const dualIncome = profile.housing_conditions?.dualIncome;
  const { known, allKnown } = incomeLimits(tiers, size, profile);
  if (!known.length) return unknown(`${size}인 가구의 소득 기준을 공고에서 확인해 주세요`);

  // 자녀·맞벌이처럼 해당 여부를 모르는 구간은 혼자서 적합의 근거가 되지 않는다.
  const certain = known.filter(
    ({ label }) =>
      (dualIncome && isDualTier(label)) || !(isChildTier(label) || /맞벌이|배우자/.test(label)),
  );
  const met =
    certain.find(({ limit }) => income <= limit) ??
    (allKnown && known.every(({ limit }) => income <= limit) ? known[0] : undefined);
  const describe = (limit: number) => `${size}인 기준 월 ${formatKrw(limit)} 이하`;
  const requirement = highestIncome(tiers, size, profile);
  if (met) {
    // 비교 숫자는 내게 적용되는 것이 확실한 구간에서만 고른다.
    const settled = certain.filter(({ label }) => !isChildTier(label));
    const dual = settled.filter(({ label }) => isDualTier(label));
    const [lowest] = (dual.length ? dual : settled)
      .filter(({ limit }) => income <= limit)
      .sort((a, b) => a.limit - b.limit);
    return lowest
      ? {
          ...eligible(describe(lowest.limit)),
          requirement: incomeRequirement(lowest, size),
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
  // 태아를 가구원으로 세면 한도가 올라간다.
  if (
    profile.housing_conditions?.pregnant &&
    known.some(({ pregnantLimit }) => pregnantLimit === undefined || income <= pregnantLimit)
  )
    return unknown('태아를 포함한 가구원 수로 확인해 주세요');
  return {
    ...ineligible(`${describe(highest.limit)}만 신청할 수 있어요`),
    requirement: incomeRequirement(highest, size),
    comparison: { value: income, limit: highest.limit },
  };
}
