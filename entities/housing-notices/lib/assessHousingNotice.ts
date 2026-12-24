import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile, HousingConditions } from '../../household-profiles/model/types';
import {
  EmploymentStatus,
  HomeOwnership,
  MarriageStatus,
} from '../../household-profiles/model/types.ts';
import type { HousingFacts } from '../model/housingDetail';
import { HousingTarget } from '../model/housingDetail.ts';
import type { AssessmentItem, HousingAssessment, MissingCondition } from '../model/housingNotice';
import { AssessmentStatus } from '../model/housingNotice.ts';
import { AssetClass, labelClasses } from './assetClass.ts';
import { formatKrw, formatManwon } from './formatHousingFacts.ts';
import { matchNoticeRegions } from './matchNoticeRegions.ts';
import { matchResidence, shortProvince } from './matchResidence.ts';

type Result = Omit<AssessmentItem, 'key' | 'label'>;
type Range = { min: number | null; max: number | null };

const { ELIGIBLE, UNKNOWN, INELIGIBLE } = AssessmentStatus;
// 공고가 기준을 밝히지 않았을 때 쓰는 흔한 기준. 적합의 근거로만 쓰고 부적합의 근거로는 쓰지 않는다.
const NEWLYWED_YEARS = 7;
const YOUTH = { min: 19, max: 39 };
const SENIOR = { min: 65, max: null };
const newlywedTargets: HousingTarget[] = [HousingTarget.NEWLYWED, HousingTarget.ENGAGED];

const eligible = (reason: string): Result => ({ status: ELIGIBLE, reason });
/** `missing`은 답하면 결과가 정해질 수 있는 조건일 때만 넣는다. */
const unknown = (reason: string, missing?: MissingCondition): Result => ({
  status: UNKNOWN,
  reason,
  ...(missing && { missing }),
});
const ineligible = (reason: string): Result => ({ status: INELIGIBLE, reason });

const addYears = (date: string, years: number) =>
  `${Number(date.slice(0, 4)) + years}${date.slice(4)}`;

/**
 * 공고와 저장한 조건을 항목별로 비교한다. 값이 없거나 애매하면 부적합으로 보지 않는다.
 * 상세가 아직 없으면 목록의 지역(`catalogRegions`, 예: "경기도 김포시")만 비교하고,
 * 희망 지역에 없을 때만 부적합으로 본다.
 */
export function assessHousingNotice(
  facts: HousingFacts | null | undefined,
  profile: HouseholdProfile,
  asOf: string,
  catalogRegions: string[] = [],
): HousingAssessment {
  if (!facts) return assessCatalogRegion(catalogRegions, profile);
  const assets = assessAssets(facts, profile, asOf);
  const results: [AssessmentItem['key'], string, Result | null][] = [
    ['region', '지역', assessRegion(facts, profile)],
    ['homeless', '무주택', assessHomeless(facts, profile)],
    ['income', '소득', assessIncome(facts, profile)],
    ['totalAssets', '총자산', assets.total],
    ['car', '자동차', assets.car],
    ['age', '나이', assessAge(facts, profile, asOf)],
    ['marriage', '혼인', assessMarriage(facts, profile, asOf)],
    ['residence', '거주지', assessResidence(facts, profile)],
    ['target', '대상', assessTarget(facts, profile, asOf)],
    ['subscription', '청약통장', assessSubscription(facts, profile)],
  ];
  const items = results.flatMap(([key, label, result]) =>
    result ? [{ key, label, ...result }] : [],
  );
  // 거주지에는 신청 요건이 아닌 우선순위 지역도 있어 전체 결과에 넣지 않는다.
  const counted = items.filter(({ key }) => key !== 'residence');
  const status =
    [INELIGIBLE, UNKNOWN].find((value) => counted.some((item) => item.status === value)) ??
    ELIGIBLE;
  return { status, items };
}

function assessCatalogRegion(
  catalogRegions: string[],
  profile: HouseholdProfile,
): HousingAssessment {
  if (!catalogRegions.length || !profile.desired_regions.length)
    return { status: UNKNOWN, items: [] };
  const regions = catalogRegions.map((region) => {
    const [sido, ...rest] = region.trim().split(/\s+/);
    return { sido, sigungu: rest.join(' ') || null };
  });
  const result = assessRegion({ regions }, profile);
  return result.status === INELIGIBLE
    ? { status: INELIGIBLE, items: [{ key: 'region', label: '지역', ...result }] }
    : { status: UNKNOWN, items: [] };
}

function assessRegion(
  { regions }: { regions: { sido: string; sigungu: string | null }[] },
  { desired_regions: desired }: HouseholdProfile,
) {
  if (!desired.length) return unknown('희망 지역을 저장하지 않았어요', 'desired_regions');
  const { matched, approximate } = matchNoticeRegions(
    desired,
    regions.map(({ sido, sigungu }) => [sido, sigungu].filter(Boolean).join(' ')),
  );
  if (matched.length)
    return eligible(
      matched.length > 1 ? `${matched[0]} 외 ${matched.length - 1}곳 공급` : `${matched[0]} 공급`,
    );
  if (approximate.length) return unknown('세부 공급 지역을 공고에서 확인해 주세요');
  return ineligible('희망 지역에 공급하는 주택이 없어요');
}

function assessHomeless(
  { homelessRequired }: HousingFacts,
  profile: HouseholdProfile,
): Result | null {
  if (homelessRequired === false) return null;
  if (homelessRequired === null) return unknown('무주택 요건을 공고에서 확인해 주세요');
  const requirement = '세대원 모두 무주택';
  const household = profile.housing_conditions?.householdHomeOwnership;
  if (household === HomeOwnership.NOT_OWNED)
    return { ...eligible(requirement), requirement, mine: '무주택' };
  if (household === HomeOwnership.OWNED)
    return { ...ineligible('무주택 세대만 신청할 수 있어요'), requirement, mine: '주택 있음' };
  return {
    ...unknown('세대원 모두 무주택인지 확인해 주세요', 'householdHomeOwnership'),
    requirement,
  };
}

/** 우선 조건으로 적힌 지역일 수도 있어 달라도 부적합으로 보지 않는다. */
function assessResidence(
  { residency, regions }: HousingFacts,
  profile: HouseholdProfile,
): Result | null {
  if (!residency) return null;
  const province = profile.applicant_residence_province ?? null;
  const district = profile.applicant_residence_district ?? null;
  const match = matchResidence(
    residency.regions,
    { province, district },
    regions.map(({ sido }) => sido),
  );
  if (match === null) return null;
  const rest = residency.regions.length - 2;
  const requirement = residency.regions.slice(0, 2).join('·') + (rest > 0 ? ` 외 ${rest}곳` : '');
  if (match === 'missing')
    return {
      ...(province
        ? unknown('사는 시·군·구를 저장하지 않았어요', 'applicant_residence_district')
        : unknown('사는 곳을 저장하지 않았어요', 'applicant_residence_province')),
      requirement,
      ...(province && { mine: shortProvince(province) }),
    };
  const mine = [province && shortProvince(province), district].filter(Boolean).join(' ');
  return match === 'match'
    ? { ...eligible(`${mine} 거주`), requirement, mine }
    : { ...unknown('우선 조건일 수 있어요. 공고문에서 확인해 주세요'), requirement, mine };
}

/** 수급자·차상위는 소득·자산 검증을 면제하는 공고가 있다. */
const mayBeExempt = ({ housing_conditions: conditions }: HouseholdProfile) =>
  Boolean(conditions?.lowIncomeEligible);

/** 수급자·차상위에게만 해당하는 면제 항목. 다른 가구의 구간이 아니라 mayBeExempt로 다룬다. */
const isWelfareExemption = (label: string) => /수급|차상위/.test(label);

/** 모든 구간이 '기준 없음'이고 값도 없으면 요건이 없는 공고다. 수급자만 면제하는 이름이면 아니다. */
function hasNoRequirement<Tier extends { label: string }>(
  tiers: Tier[],
  isBlank: (tier: Tier) => boolean,
) {
  return (
    tiers.length > 0 &&
    tiers.every(
      (tier) =>
        tier.label.startsWith('기준 없음') && !isWelfareExemption(tier.label) && isBlank(tier),
    )
  );
}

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

function assessIncome({ income: listed }: HousingFacts, profile: HouseholdProfile): Result | null {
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

/** 자산 구간을 고를 내 계층. 둘 이상이거나 애매하면 null */
function assetClassOf(facts: HousingFacts, profile: HouseholdProfile, asOf: string) {
  const status = profile.marriage_status;
  const conditions = profile.housing_conditions;
  // 65세 이상이거나 올해 65세가 되는 사람이 있으면 고령자일 수도 있다. 태어난 해를 모르면 막지 않는다.
  const maybeSenior = birthYears(profile).some(
    (year) => year !== undefined && inAgeRange(year, SENIOR, asOf) !== false,
  );
  if (hasPartner(status)) {
    const newlywed = newlywedTargets.some((target) => inTarget(target, facts, profile, asOf));
    return newlywed && !maybeSenior ? AssetClass.NEWLYWED : null;
  }
  if (status !== MarriageStatus.OTHER) return null;
  const childless = conditions?.children?.length === 0 && !conditions.pregnant;
  const employment = conditions?.employmentStatus;
  const isStudent = childless && employment === EmploymentStatus.STUDENT;
  if (maybeSenior)
    return !isStudent && coupleInAgeRange(profile, SENIOR, asOf) ? AssetClass.SENIOR : null;
  const youthAge = coupleInAgeRange(profile, YOUTH, asOf);
  // 학생은 청년으로도 신청할 수 있어 청년 나이가 확실히 아닐 때만 대학생으로 확정한다.
  if (isStudent) return youthAge === false ? AssetClass.STUDENT : null;
  // 공고의 나이 요건에 맞아도 흔한 청년 나이를 벗어나면 청년이라고 확정하지 않는다.
  const isYouth = youthAge && inTarget(HousingTarget.YOUTH, facts, profile, asOf);
  return childless && employment && isYouth ? AssetClass.YOUTH : null;
}

/** 계층을 정하는 데 필요한 조건 중 처음으로 빈 것 */
function missingForClass(profile: HouseholdProfile): MissingCondition | undefined {
  const { marriage_status: status, housing_conditions: conditions } = profile;
  if (status === null) return 'marriage_status';
  if (hasPartner(status))
    return status === MarriageStatus.MARRIED && !profile.marriage_registered_on
      ? 'marriage_registered_on'
      : undefined;
  if (conditions?.applicantBirthYear == null) return 'applicantBirthYear';
  if (conditions.children == null) return 'children';
  return conditions.employmentStatus == null ? 'employmentStatus' : undefined;
}

/** 빈 조건을 답하면 될 수 있는 계층 */
function possibleClasses(facts: HousingFacts, profile: HouseholdProfile, asOf: string) {
  const conditions = profile.housing_conditions;
  const statuses = profile.marriage_status
    ? [profile.marriage_status]
    : Object.values(MarriageStatus);
  // 청년, 청년도 고령자도 아닌 나이, 고령자
  const years = conditions?.applicantBirthYear
    ? [conditions.applicantBirthYear]
    : [30, 50, 70].map((age) => Number(asOf.slice(0, 4)) - age);
  const employments = conditions?.employmentStatus
    ? [conditions.employmentStatus]
    : [EmploymentStatus.EMPLOYED, EmploymentStatus.STUDENT];
  const classes = statuses.flatMap((marriage_status) =>
    years.flatMap((applicantBirthYear) =>
      employments.map((employmentStatus) => {
        const answered = {
          ...profile,
          marriage_status,
          marriage_registered_on: profile.marriage_registered_on ?? asOf,
          housing_conditions: {
            ...conditions,
            applicantBirthYear,
            employmentStatus,
            children: conditions?.children ?? [],
          },
        };
        return assetClassOf(facts, answered, asOf);
      }),
    ),
  );
  return [...new Set(classes)];
}

type AssetRows = { total: Result | null; car: Result | null };

function assessAssets(facts: HousingFacts, profile: HouseholdProfile, asOf: string): AssetRows {
  const { assets: listed } = facts;
  const isBlank = ({ totalAssetsKrw, carKrw }: AssetTier) =>
    totalAssetsKrw === null && carKrw === null;
  if (hasNoRequirement(listed, isBlank)) return { total: null, car: null };
  const tiers = listed.filter((tier) => !isBlank(tier) || !isWelfareExemption(tier.label));
  if (!tiers.length) return { total: unknown('자산 기준을 공고에서 확인해 주세요'), car: null };

  const mine = assetClassOf(facts, profile, asOf);
  const rows = judgeAssets(tiers, mine, profile);
  const classes = mine ? [mine] : [null, ...possibleClasses(facts, profile, asOf)];
  /** 이 조건들로 답했을 때 줄의 결과가 정해질 수 있는지 */
  const settles = (key: keyof AssetRows, answers: HousingConditions[]) =>
    answers.some((answer) => {
      const conditions = { ...profile.housing_conditions, ...answer };
      return classes.some(
        (assetClass) =>
          judgeAssets(tiers, assetClass, { ...profile, housing_conditions: conditions })[key]
            ?.status !== UNKNOWN,
      );
    });
  const explain = (key: keyof AssetRows, name: string, answers: HousingConditions[]) => {
    const row = rows[key];
    if (row?.status !== UNKNOWN) return row;
    if (row.missing)
      return settles(key, answers)
        ? row
        : { ...row, ...unknown(`${name} 기준을 공고에서 확인해 주세요`), missing: undefined };
    const missing = mine ? undefined : missingForClass(profile);
    return missing && settles(key, [{}]) ? { ...row, missing } : row;
  };
  const most = Number.MAX_SAFE_INTEGER;
  return {
    total: explain('total', '총자산', [{ totalAssetsKrw: 0 }, { totalAssetsKrw: most }]),
    car: explain('car', '자동차', [
      { hasVehicle: true, vehicleValueKrw: 0 },
      { hasVehicle: true, vehicleValueKrw: most },
    ]),
  };
}

type AssetTier = HousingFacts['assets'][number];

/** 총자산과 자동차는 같은 구간에서 함께 맞아야 하므로 판정은 한 번에 하고 줄만 나눈다. */
function judgeAssets(
  tiers: AssetTier[],
  mine: AssetClass | null,
  profile: HouseholdProfile,
): AssetRows {
  const own = tiers.filter(({ label }) => {
    const classes = labelClasses(label);
    return !mine || !classes.length || classes.includes(mine);
  });
  const applied = own.length ? own : tiers;
  const conditions = profile.housing_conditions;
  const totalValue = conditions?.totalAssetsKrw ?? null;
  const carValue = conditions?.hasVehicle === false ? 0 : (conditions?.vehicleValueKrw ?? null);

  const total = compareAsset(
    '총자산',
    totalValue,
    applied.map(({ totalAssetsKrw }) => totalAssetsKrw),
    { reason: '총자산을 저장하지 않았어요', missing: 'totalAssetsKrw' },
    '0원 이하',
  );
  // 다른 계층의 구간에만 자동차 기준이 있어도 줄을 남겨 확인하게 한다.
  const car = tiers.some(({ carKrw }) => carKrw !== null)
    ? compareAsset(
        '자동차',
        carValue,
        applied.map(({ carKrw }) => carKrw),
        conditions?.hasVehicle == null
          ? { reason: '자동차 보유 여부를 저장하지 않았어요', missing: 'hasVehicle' }
          : { reason: '자동차가액을 저장하지 않았어요', missing: 'vehicleValueKrw' },
        '차 없음',
      )
    : null;
  if (car && conditions?.hasVehicle === false) car.mine = '차 없음';

  const isOver = (value: number | null, limit: number | null) =>
    value !== null && limit !== null && value > limit;
  const everyTierOver = applied.every(
    ({ totalAssetsKrw, carKrw }) => isOver(totalValue, totalAssetsKrw) || isOver(carValue, carKrw),
  );
  if (!everyTierOver) return { total, car };
  // 구간마다 넘은 기준이 달라 혼자 부적합인 줄이 없으면 총자산 줄로 알린다.
  const alone = [total, car].some((row) => row?.status === INELIGIBLE);
  const rejected = alone
    ? total
    : {
        ...total,
        ...ineligible('총자산과 자동차 기준을 함께 만족하는 구간이 없어요'),
        // 총자산 기준만 보이면 맞는 것처럼 읽힌다.
        requirement: undefined,
      };
  if (!mayBeExempt(profile)) return { total: rejected, car };
  const exempt = (row: Result): Result => ({
    ...row,
    ...(row.status === INELIGIBLE && unknown('자산 검증을 면제받는지 공고에서 확인해 주세요')),
    comparison: undefined,
  });
  return { total: exempt(rejected), car: car && exempt(car) };
}

/** 총자산이나 자동차 한 줄. 모든 구간의 결과가 같을 때만 적합·부적합으로 본다. */
function compareAsset(
  name: string,
  value: number | null,
  limits: (number | null)[],
  unsaved: Pick<Result, 'reason' | 'missing'>,
  /** 한도가 0원일 때 기준을 쓰는 말 */
  zero: string,
): Result {
  const known = limits.filter((limit) => limit !== null);
  const mine = value === null ? undefined : formatManwon(value);
  if (!known.length) return { ...unknown(`${name} 기준을 공고에서 확인해 주세요`), mine };
  const allKnown = known.length === limits.length;
  const lowest = Math.min(...known);
  const highest = Math.max(...known);
  // 한도가 없는 구간이 있으면 최대 금액을 말할 수 없다.
  const highestText = highest === 0 ? `기준 ${zero}` : `최대 ${formatKrw(highest)}`;
  const most = allKnown ? ` (${highestText})` : '';
  const under = (limit: number) => (limit === 0 ? zero : `${formatManwon(limit)} 이하`);
  const requirement = !allKnown
    ? undefined
    : lowest === highest
      ? under(highest)
      : `최대 ${formatManwon(highest)}`;
  if (value === null)
    return { ...unknown(`${unsaved.reason}${most}`), requirement, missing: unsaved.missing };
  if (allKnown && value <= lowest)
    return {
      ...eligible(lowest === 0 ? zero : `${formatKrw(lowest)} 이하`),
      requirement: under(lowest),
      mine,
      comparison: { value, limit: lowest },
    };
  if (allKnown && value > highest)
    return {
      ...ineligible(`${name} 기준을 넘어요${most}`),
      requirement: under(highest),
      mine,
      comparison: { value, limit: highest },
    };
  return { ...unknown(`적용되는 ${name} 구간을 확인해 주세요${most}`), requirement, mine };
}

/** 태어난 해만 알아서 만 나이는 1년 범위다. 범위가 경계에 걸치면 null */
function inAgeRange(birthYear: number | undefined, { min, max }: Range, asOf: string) {
  if (birthYear === undefined) return null;
  const oldest = Number(asOf.slice(0, 4)) - birthYear;
  const youngest = oldest - 1;
  if ((min !== null && oldest < min) || (max !== null && youngest > max)) return false;
  return (min === null || youngest >= min) && (max === null || oldest <= max) ? true : null;
}

function birthYears(profile: HouseholdProfile) {
  const conditions = profile.housing_conditions;
  return [
    conditions?.applicantBirthYear ?? undefined,
    ...(hasPartner(profile.marriage_status) ? [conditions?.partnerBirthYear ?? undefined] : []),
  ];
}

/** 본인이나 배우자 중 한 명이라도 나이 안이면 true, 모두 밖이면 false */
function coupleInAgeRange(profile: HouseholdProfile, range: Range, asOf: string) {
  const inside = birthYears(profile).map((year) => inAgeRange(year, range, asOf));
  if (inside.includes(true)) return true;
  return inside.includes(null) ? null : false;
}

/** 태어난 해를 모르는 사람의 조건. 모두 알면 undefined */
function missingBirthYear(profile: HouseholdProfile): MissingCondition | undefined {
  const [applicant, ...partner] = birthYears(profile);
  if (applicant === undefined) return 'applicantBirthYear';
  return partner.includes(undefined) ? 'partnerBirthYear' : undefined;
}

function assessAge(
  { ageRange }: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
): Result | null {
  if (!ageRange) return null;
  const { min, max } = ageRange;
  if (min === null && max === null) return unknown('나이 요건을 공고에서 확인해 주세요');
  const range = [min !== null && `만 ${min}세 이상`, max !== null && `만 ${max}세 이하`]
    .filter(Boolean)
    .join(' ');
  const inside = coupleInAgeRange(profile, ageRange, asOf);
  const mine =
    birthYears(profile)
      .flatMap((year) => (year === undefined ? [] : [`${year}년생`]))
      .join(' · ') || undefined;
  const missing = missingBirthYear(profile);
  const result =
    inside === null
      ? unknown(
          missing
            ? `태어난 해를 모두 저장하지 않았어요 (${range})`
            : `생일에 따라 달라져요 (${range})`,
          missing,
        )
      : inside
        ? eligible(range)
        : ineligible(`${range}만 신청할 수 있어요`);
  return { ...result, requirement: range, mine };
}

/** 혼인신고일부터 maxYears년이 지나지 않았는지. 날짜를 모르면 null */
function marriedWithin(profile: HouseholdProfile, maxYears: number, asOf: string) {
  const registered = profile.marriage_registered_on;
  return registered ? asOf <= addYears(registered, maxYears) : null;
}

type MarriageRule = NonNullable<HousingFacts['marriage']>;

function marriageRequirement(
  { maxYears, includesEngaged, unmarriedRequired }: MarriageRule,
  status: HouseholdProfile['marriage_status'],
) {
  if (unmarriedRequired) return '미혼';
  if (includesEngaged && (status === MarriageStatus.PROSPECTIVE || maxYears === null))
    return '예비신혼부부 가능';
  return maxYears === null ? undefined : `${maxYears}년 이내`;
}

/** 혼인 몇 년째인지. 기념일 당일은 marriedWithin처럼 아직 그 해가 지나지 않은 것으로 센다. */
function marriageYear(registered: string, asOf: string) {
  const years = Number(asOf.slice(0, 4)) - Number(registered.slice(0, 4));
  return Math.max(asOf > addYears(registered, years) ? years + 1 : years, 1);
}

function describeMarriage(profile: HouseholdProfile, asOf: string) {
  const { marriage_status: status, marriage_registered_on: registered } = profile;
  if (status === MarriageStatus.PROSPECTIVE) return '예비부부';
  if (status === MarriageStatus.OTHER) return '미혼';
  return status && registered ? `${marriageYear(registered, asOf)}년째` : undefined;
}

function assessMarriage(
  facts: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
): Result | null {
  const { marriage } = facts;
  if (!marriage) return null;
  return {
    ...judgeMarriage(marriage, facts, profile, asOf),
    requirement: marriageRequirement(marriage, profile.marriage_status),
    mine: describeMarriage(profile, asOf),
  };
}

function judgeMarriage(
  marriage: MarriageRule,
  { targetGroups }: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
): Result {
  const status = profile.marriage_status;
  if (status === null) {
    const isStated =
      marriage.unmarriedRequired || marriage.includesEngaged || marriage.maxYears !== null;
    return isStated
      ? unknown('혼인 상태를 저장하지 않았어요', 'marriage_status')
      : unknown('혼인 요건을 공고에서 확인해 주세요');
  }
  if (marriage.unmarriedRequired) {
    if (status === MarriageStatus.MARRIED) return ineligible('미혼만 신청할 수 있어요');
    return status === MarriageStatus.PROSPECTIVE
      ? unknown('미혼 요건이 있어 신청·입주 시점의 혼인 상태를 확인해 주세요')
      : eligible('미혼 요건');
  }
  if (status === MarriageStatus.PROSPECTIVE)
    return marriage.includesEngaged
      ? eligible('예비신혼부부도 신청할 수 있어요')
      : unknown('예비부부가 신청할 수 있는지 공고에서 확인해 주세요');
  const { maxYears } = marriage;
  if (status !== MarriageStatus.MARRIED || maxYears === null)
    return unknown('혼인 요건을 공고에서 확인해 주세요');
  const within = marriedWithin(profile, maxYears, asOf);
  if (within === null) return unknown('혼인신고일을 저장하지 않았어요', 'marriage_registered_on');
  if (within) return eligible(`혼인 ${maxYears}년 이내`);
  const newlywedsOnly =
    targetGroups.length > 0 && targetGroups.every((target) => newlywedTargets.includes(target));
  return newlywedsOnly
    ? ineligible(`혼인 ${maxYears}년 이내만 신청할 수 있어요`)
    : unknown(`혼인 ${maxYears}년이 지났어요. 다른 대상에 해당하는지 확인해 주세요`);
}

/** 공고의 나이 요건으로 판정한다. 공고에 없으면 흔한 기준 밖이어도 null */
function inTargetAge(
  { ageRange }: HousingFacts,
  usual: Range,
  profile: HouseholdProfile,
  asOf: string,
) {
  if (ageRange && (ageRange.min !== null || ageRange.max !== null))
    return coupleInAgeRange(profile, ageRange, asOf);
  return coupleInAgeRange(profile, usual, asOf) || null;
}

/** 대상 계층에 해당하면 true, 아니면 false, 조건이 비었거나 경계면 null */
function inTarget(
  target: HousingTarget,
  facts: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
): boolean | null {
  const { marriage } = facts;
  const status = profile.marriage_status;
  const conditions = profile.housing_conditions;
  switch (target) {
    case HousingTarget.GENERAL:
      return true;
    case HousingTarget.NEWLYWED:
      if (status === MarriageStatus.MARRIED)
        return marriage?.maxYears == null
          ? marriedWithin(profile, NEWLYWED_YEARS, asOf) || null
          : marriedWithin(profile, marriage.maxYears, asOf);
      if (status === MarriageStatus.PROSPECTIVE) return marriage?.includesEngaged ?? null;
      return status === null ? null : false;
    case HousingTarget.ENGAGED:
      return status === null ? null : status === MarriageStatus.PROSPECTIVE;
    case HousingTarget.NEWBORN:
      return hasNewborn(profile, asOf);
    case HousingTarget.MULTI_CHILD: {
      if (!conditions?.children) return null;
      const minors = conditions.children.filter(
        ({ bornOn }) => !bornOn || bornOn > addYears(asOf, -19),
      );
      const count = minors.length + (conditions.pregnant ? 1 : 0);
      return count === 2 ? null : count > 2;
    }
    case HousingTarget.SENIOR:
      return inTargetAge(facts, SENIOR, profile, asOf);
    case HousingTarget.YOUTH: {
      const inside = inTargetAge(facts, YOUTH, profile, asOf);
      // 청년 유형은 미혼만 받는 공고가 많다.
      return inside && status !== MarriageStatus.OTHER ? null : inside;
    }
    case HousingTarget.STUDENT:
      return conditions?.employmentStatus === EmploymentStatus.STUDENT ? true : null;
    case HousingTarget.LOW_INCOME:
      return conditions?.lowIncomeEligible ?? null;
    default:
      return null;
  }
}

function hasNewborn({ housing_conditions: conditions }: HouseholdProfile, asOf: string) {
  if (conditions?.pregnant) return true;
  const since = addYears(asOf, -2);
  const children = conditions?.children?.map(({ bornOn }) => {
    if (bornOn && bornOn >= since) return true;
    const undecided = !bornOn || (bornOn.length === 7 && bornOn === since.slice(0, 7));
    return undecided ? null : false;
  });
  if (children?.includes(true)) return true;
  return !children || children.includes(null) || conditions?.pregnant == null ? null : false;
}

/** 저장한 조건으로 판별할 수 없는 계층 */
const undecidableTargets: HousingTarget[] = [
  HousingTarget.STUDENT,
  HousingTarget.DISABLED,
  HousingTarget.SINGLE_PARENT,
  HousingTarget.CARE_LEAVER,
  HousingTarget.OTHER,
];

/**
 * 대상 계층을 판별하려면 더 답해야 하는 조건. 답해도 정해지지 않으면 undefined.
 * 답이 이 계층을 빼는 데만 쓰이면 `canReject`일 때만 묻는다.
 */
function missingForTarget(
  target: HousingTarget,
  facts: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
  canReject: boolean,
): MissingCondition | undefined {
  if (inTarget(target, facts, profile, asOf) !== null) return undefined;
  const { marriage_status: status, housing_conditions: conditions } = profile;
  const hasUndatedChild = conditions?.children?.some(({ bornOn }) => !bornOn);
  switch (target) {
    case HousingTarget.NEWLYWED:
      if (status === null) return 'marriage_status';
      return status === MarriageStatus.MARRIED && !profile.marriage_registered_on
        ? 'marriage_registered_on'
        : undefined;
    case HousingTarget.ENGAGED:
      return 'marriage_status';
    case HousingTarget.NEWBORN:
      if (!conditions?.children || hasUndatedChild) return 'children';
      return conditions.pregnant == null ? 'pregnant' : undefined;
    case HousingTarget.MULTI_CHILD:
      if (!conditions?.children) return 'children';
      if (conditions.pregnant == null) return 'pregnant';
      return hasUndatedChild && canReject ? 'children' : undefined;
    case HousingTarget.SENIOR:
      // 배우자가 있으면 배우자의 나이로도 해당할 수 있다.
      return missingBirthYear(profile) ?? (status === null ? 'marriage_status' : undefined);
    case HousingTarget.YOUTH: {
      if (inTargetAge(facts, YOUTH, profile, asOf))
        return status === null ? 'marriage_status' : undefined;
      if (!hasPartner(status)) return missingBirthYear(profile);
      // 부부는 청년 나이여도 확인 필요라서 태어난 해로는 부적합만 정할 수 있다.
      const { ageRange } = facts;
      const isStated = ageRange !== null && (ageRange.min !== null || ageRange.max !== null);
      const isOut = (year: number | undefined) =>
        year === undefined || (ageRange && inAgeRange(year, ageRange, asOf) === false);
      return isStated && canReject && birthYears(profile).every(isOut)
        ? missingBirthYear(profile)
        : undefined;
    }
    case HousingTarget.STUDENT:
      return conditions?.employmentStatus == null ? 'employmentStatus' : undefined;
    case HousingTarget.LOW_INCOME:
      return 'lowIncomeEligible';
    default:
      return undefined;
  }
}

function assessTarget(facts: HousingFacts, profile: HouseholdProfile, asOf: string): Result {
  const { targetGroups } = facts;
  const names = targetGroups.join('·');
  const requirement = names
    ? targetGroups.slice(0, 2).join('·') +
      (targetGroups.length > 2 ? ` 외 ${targetGroups.length - 2}` : '')
    : undefined;
  const matched = targetGroups.filter((target) => inTarget(target, facts, profile, asOf));
  if (matched.length)
    return { ...eligible(`${matched.join('·')} 대상`), requirement, mine: matched.join('·') };
  const decidable = targetGroups.filter((target) => !undecidableTargets.includes(target));
  const open = decidable.filter((target) => inTarget(target, facts, profile, asOf) === null);
  const hasOther = targetGroups.includes(HousingTarget.OTHER);
  if (!decidable.length || hasOther || open.length) {
    const [missing] = targetGroups.flatMap((target) => {
      const canReject = !hasOther && open.every((other) => other === target);
      return missingForTarget(target, facts, profile, asOf, canReject) ?? [];
    });
    const reason = names
      ? `${names} 중 해당하는지 확인해 주세요`
      : '신청 대상을 공고에서 확인해 주세요';
    return { ...unknown(reason, missing), requirement };
  }
  return { ...ineligible(`${names}만 신청할 수 있어요`), requirement };
}

function assessSubscription(
  { subscriptionAccount }: HousingFacts,
  profile: HouseholdProfile,
): Result | null {
  const { required, minPayments } = subscriptionAccount;
  if (required === false) return null;
  if (required === null) return unknown('청약통장 요건을 공고에서 확인해 주세요');
  const requirement = minPayments ? `${minPayments}회 이상 납입` : '가입';
  const conditions = profile.housing_conditions;
  if (conditions?.hasHousingSubscription === false)
    return { ...ineligible('청약통장이 있어야 신청할 수 있어요'), requirement, mine: '없음' };
  if (!conditions?.hasHousingSubscription)
    return {
      ...unknown('청약통장 가입 여부를 확인해 주세요', 'hasHousingSubscription'),
      requirement,
    };
  const joined = { requirement, mine: '가입함' };
  if (minPayments === null)
    return { ...unknown('필요한 납입 횟수를 공고에서 확인해 주세요'), ...joined };
  if (minPayments === 0) return { ...eligible('청약통장 가입'), ...joined };
  const payments = conditions.subscriptionPayments ?? null;
  if (payments === null)
    return {
      ...unknown(`납입 횟수를 저장하지 않았어요 (${minPayments}회 이상)`, 'subscriptionPayments'),
      ...joined,
    };
  return {
    ...(payments >= minPayments
      ? eligible(requirement)
      : ineligible(`${minPayments}회 이상 납입해야 신청할 수 있어요`)),
    requirement,
    mine: `${payments}회`,
  };
}
