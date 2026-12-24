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

/** 맞벌이가 아닌 가구를 가리키는 말 */
const nonDualWords =
  /맞벌이(?:\s*(?:가구|부부|세대))?(?:가|는)?\s*(?:아님|아닌|제외)|(?:외벌이|홑벌이)(?!(?:가|는)?\s*(?:아님|아닌|제외))/g;
const namesDual = (label: string) => /맞벌이|배우자.*소득|모두 소득/.test(label);
const withoutNonDual = (label: string) => label.replace(nonDualWords, '');
/** 맞벌이가 아닌 가구만 가리키는 구간. '외벌이 100%·맞벌이 120%'처럼 둘 다 적으면 아니다. */
const isNonDualTier = (label: string) =>
  withoutNonDual(label) !== label && !namesDual(withoutNonDual(label));
const isDualTier = (label: string) => namesDual(label) && !isNonDualTier(label);
const namesBothKinds = (label: string) => isDualTier(label) && withoutNonDual(label) !== label;
const isChildTier = (label: string) => /자녀|출생|출산|태아|한부모|신생아/.test(label);

const withoutNotes = (label: string) => label.replace(/\([^)]*\)/g, '');
/** 자녀 수나 '예비신혼부부 맞벌이 가산'처럼 더 맞아야 하는 조건이 있는 구간 */
const isConditionalTier = (label: string) =>
  isChildTier(label) || withoutNotes(label).includes('가산');
/** 구간 이름의 비율. '20%p'는 더하는 폭이라 뺀다. */
const percentsOf = (label: string) =>
  [...label.matchAll(/(\d+(?:\.\d+)?)\s*%(?!p)/g)].map(([, percent]) => Number(percent));

/** 구간의 대상으로 적힌 가구원 수. 괄호 안의 가산 안내는 대상이 아니고, 여럿이면 알 수 없다. */
function subjectSize(label: string) {
  const subject = withoutNotes(label);
  const named = [...subject.matchAll(/(\d+)인 ?(?:(이상|이하) ?)?가구/g)];
  if (new Set(named.map(([name]) => name.replace(/ /g, ''))).size !== 1) return null;
  if (/가구(?:가|는)?\s*(?:아님|아닌|제외)/.test(subject)) return null;
  const [, count, bound] = named[0];
  return {
    min: bound === '이하' ? 1 : Number(count),
    max: bound === '이상' ? Infinity : Number(count),
  };
}

/**
 * '2인 가구'처럼 내 가구원 수만 적은 구간인지. '2인 가구·출산자녀 가산 110%'는 둘 중 하나면 되지만,
 * 자녀 조건을 달리 적은 구간은 가구원 수만으로 해당한다고 볼 수 없다.
 */
function namesMySize(label: string, size: number) {
  const named = subjectSize(label);
  if (named?.min !== size || named.max !== size) return false;
  return (
    !isChildTier(label) || /인 ?가구\s*·\s*출산\s*자녀 가산\s*\d+\s*%/.test(withoutNotes(label))
  );
}

/** '1인 가구', '3인 이상 가구'처럼 다른 가구원 수만 적은 구간인지. 금액표에 내 가구원 수가 있으면 아니다. */
function excludesSize({ label, monthlyLimitKrwByHouseholdSize: limits }: IncomeTier, size: number) {
  const named = subjectSize(label);
  if (!named || !limits || limits[size] !== undefined) return false;
  // '2인 가구·출산자녀 가산'은 가구원 수가 달라도 해당할 수 있고, '3순위 본인 1인 가구'는
  // 본인 소득만 1인 기준으로 본다는 뜻일 수 있다.
  if (/가구\s*(?:·|또는)|본인/.test(withoutNotes(label))) return false;
  return size < named.min || size > named.max;
}

/** 가구원 수와 맞벌이 여부로 내게 적용되는 것이 확실한 구간 */
function isMySizeTier(label: string, size: number, dualIncome: boolean | null | undefined) {
  return (
    dualIncome != null &&
    isDualTier(label) === dualIncome &&
    !namesBothKinds(label) &&
    namesMySize(label, size)
  );
}

/**
 * '맞벌이 120% 이하·출산자녀 가산 120% 이하'처럼 `·`로 나눈 조각 하나가 맞벌이 여부와 비율을
 * 자녀 조건 없이 적은 구간인지. '맞벌이 신혼부부 또는 출생자녀 가산 20%p 120% 이하'처럼 '또는'으로
 * 나누면 끝에 적은 비율을 함께 쓴다. 비율이 모두 같아야 금액이 그 조각의 것이고, 자녀 조각은 비율이
 * 따로 있어야 다른 선택지다. 다른 가구원 수를 적은 조각일 수 있어 'N인'이 있으면 뺀다.
 */
function hasCompleteSegment(
  { label, percent }: Pick<IncomeTier, 'label' | 'percent'>,
  dualIncome: boolean | null | undefined,
) {
  if (dualIncome == null || percent === null || namesBothKinds(label)) return false;
  if (percentsOf(label).some((listed) => listed !== percent)) return false;
  const shared = label.includes('또는') && /\d\s*%\s*이하/.test(label);
  const segments = label.split(shared ? /또는/ : /·/);
  return (
    segments.length > 1 &&
    segments.every(
      (segment) => shared || !isChildTier(segment) || percentsOf(segment).length > 0,
    ) &&
    segments.some(
      (segment) =>
        (dualIncome ? isDualTier(segment) : isNonDualTier(segment)) &&
        (shared || /\d\s*%\s*이하/.test(segment)) &&
        !isConditionalTier(segment) &&
        !/\d+인/.test(segment),
    )
  );
}

/** '맞벌이 … 또는 출생자녀 가산', '맞벌이 120% 이하·출산자녀 가산 120% 이하' */
const childOrDual = /맞벌이.*또는.*자녀|맞벌이[^·]*%[^·]*·[^·]*자녀[^·]*%/;
/** '대학생·청년·맞벌이 신혼부부', '신생아 일반·추첨 및 맞벌이 구간' */
const groupOrDual = /청년·맞벌이|및 맞벌이/;

/** 맞벌이라고 적혀 있어도 외벌이 가구에 해당할 수 있는 구간 */
function mayCoverOneIncome(label: string, size: number, profile: HouseholdProfile) {
  if (groupOrDual.test(label)) return true;
  const { children, pregnant } = profile.housing_conditions ?? {};
  // 부부 둘뿐인 가구에는 자녀가 없다.
  const isChildless = children
    ? children.length === 0
    : hasPartner(profile.marriage_status) && size <= 2;
  return childOrDual.test(label) && (!isChildless || Boolean(pregnant));
}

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

/** 구간 이름에 적힌 면적 조건 전부 */
const areaText = (label: string) =>
  (label.match(/\d+(?:\.\d+)?\s*㎡\s*(?:이하|초과)?/g) ?? []).join().replace(/\s/g, '');

/** 공급 유형과 순위. '우선공급 1순위' → '1순위,우선' */
const supplyText = (label: string) =>
  [...new Set(label.match(/우선|일반|추첨|특별|\d(?:·\d)*순위/g))].sort().join();

/**
 * 내 가구원 수를 적은 구간이 이 구간을 대신하는지. 맞벌이 여부·면적·공급 유형이 같고 비율이 더
 * 높지 않을 때만이다. 맞벌이와 외벌이를 함께 적은 구간은 알 수 없다.
 */
const replaces = (named: Omit<IncomeTier, 'source'>, tier: Omit<IncomeTier, 'source'>) =>
  ![named, tier].some(({ label }) => namesBothKinds(label)) &&
  isDualTier(named.label) === isDualTier(tier.label) &&
  areaText(named.label) === areaText(tier.label) &&
  supplyText(named.label) === supplyText(tier.label) &&
  named.basis === tier.basis &&
  named.percent !== null &&
  tier.percent !== null &&
  tier.percent <= named.percent;

/** 가구원 수에 맞는 구간별 한도. 외벌이면 맞벌이 구간을, 맞벌이면 맞벌이가 아닌 구간을 뺀다. */
function incomeLimits(tiers: IncomeTier[], size: number, profile: HouseholdProfile) {
  const dualIncome = profile.housing_conditions?.dualIncome;
  // 부부인데 1인으로 저장했으면 가구원 수로 구간을 뺄 수 없다.
  const isSizeSure = !(size === 1 && hasPartner(profile.marriage_status));
  const possible = tiers
    .filter(
      ({ label }) =>
        !(dualIncome === false && isDualTier(label) && !mayCoverOneIncome(label, size, profile)) &&
        !(dualIncome && isNonDualTier(label)),
    )
    .map((tier) => ({
      ...tier,
      limit: tier.monthlyLimitKrwByHouseholdSize?.[size],
      pregnantLimit: tier.monthlyLimitKrwByHouseholdSize?.[size + 1],
    }));
  // 내 가구원 수를 적은 구간이 있으면, 그 금액이 없는 같은 종류의 구간은 내 구간이 아니다.
  const named = possible.filter(
    ({ label, limit }) => isSizeSure && limit !== undefined && namesMySize(label, size),
  );
  const applied = possible.filter(
    (tier) =>
      tier.limit !== undefined ||
      !tier.monthlyLimitKrwByHouseholdSize ||
      !((isSizeSure && excludesSize(tier, size)) || named.some((mine) => replaces(mine, tier))),
  );
  const known = applied.flatMap((tier) =>
    tier.limit === undefined ? [] : [{ ...tier, limit: tier.limit }],
  );
  return {
    known,
    allKnown: known.length > 0 && known.length === applied.length,
    // 태아를 세면 가구원 수가 달라져 위에서 뺀 구간도 내 구간일 수 있다.
    pregnantLimits: possible
      .filter((tier) => !(isSizeSure && excludesSize(tier, size + 1)))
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
  const certain = known.filter(({ label, percent }) => {
    if (isMySizeTier(label, size, dualIncome)) return true;
    if (hasCompleteSegment({ label, percent }, dualIncome)) return true;
    if (isConditionalTier(label)) return false;
    if (isNonDualTier(label)) return dualIncome === false;
    return (dualIncome && isDualTier(label)) || !/맞벌이|배우자/.test(label);
  });
  const met =
    certain.find(({ limit }) => income <= limit) ??
    (allKnown && known.every(({ limit }) => income <= limit) ? known[0] : undefined);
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
  // 태아를 가구원으로 세면 한도가 올라간다.
  if (
    profile.housing_conditions?.pregnant &&
    pregnantLimits.some((limit) => limit === undefined || income <= limit)
  )
    return unknown('태아를 포함한 가구원 수로 확인해 주세요');
  return {
    ...ineligible(`${describe(highest.limit)}만 신청할 수 있어요`),
    requirement: incomeRequirement(highest, size, profile),
    comparison: { value: income, limit: highest.limit },
  };
}
