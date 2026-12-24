import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile, HousingConditions } from '../../household-profiles/model/types';
import { EmploymentStatus, MarriageStatus } from '../../household-profiles/model/types.ts';
import type { HousingFacts } from '../model/housingDetail';
import { HousingTarget } from '../model/housingDetail.ts';
import type { MissingCondition } from '../model/housingNotice';
import type { TargetRules } from './assessHousehold';
import {
  birthYears,
  coupleInAgeRange,
  inAgeRange,
  inTarget,
  newlywedTargets,
  SENIOR,
  YOUTH,
} from './assessHousehold.ts';
import type { Result } from './assessmentResult';
import {
  eligible,
  hasNoRequirement,
  INELIGIBLE,
  ineligible,
  isWelfareExemption,
  mayBeExempt,
  UNKNOWN,
  unknown,
} from './assessmentResult.ts';
import { AssetClass, labelClasses } from './assetClass.ts';
import { formatKrw, formatManwon } from './formatHousingFacts.ts';

/** 자산 구간이나 공급 유형을 고를 내 계층. 둘 이상이거나 애매하면 null */
export function assetClassOf(facts: TargetRules, profile: HouseholdProfile, asOf: string) {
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

export function assessAssets(
  facts: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
): AssetRows {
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

/** 부모의 자산만 보는 구간. 부모의 자산은 묻지 않아 비교할 수 없다. '본인과 부모'는 아니다. */
const isParentsTier = ({ label }: AssetTier) =>
  /(?<![가-힣])부모\s*총자산/.test(label) && !/본인\s*(?:과|및|·)\s*부모/.test(label);

/** '기준 없음(일반공급)' 옆에 '일반공급 자동차'가 따로 있으면 앞의 구간은 자동차 기준을 말하지 않는다. */
function isSilentOnCar({ label, totalAssetsKrw, carKrw }: AssetTier, tiers: AssetTier[]) {
  const supply = label.match(/^기준 없음\(([^)]*일반공급)\)$/)?.[1];
  if (!supply || totalAssetsKrw !== null || carKrw !== null) return false;
  return tiers.some((other) => other.carKrw !== null && other.label.startsWith(supply));
}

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
  const candidates = own.length ? own : tiers;
  const applied = candidates.filter((tier) => !isParentsTier(tier));
  const hasParentsTier = applied.length < candidates.length;
  const conditions = profile.housing_conditions;
  const totalValue = conditions?.totalAssetsKrw ?? null;
  const carValue = conditions?.hasVehicle === false ? 0 : (conditions?.vehicleValueKrw ?? null);

  const total = compareAsset(
    '총자산',
    totalValue,
    applied.map(({ totalAssetsKrw }) => totalAssetsKrw),
    { reason: '총자산을 저장하지 않았어요', missing: 'totalAssetsKrw' },
    '0원 이하',
    hasParentsTier,
  );
  if (hasParentsTier && mine === AssetClass.YOUTH && total.status === UNKNOWN && !total.missing)
    total.reason = '부모님 총자산 기준도 있어요. 공고에서 확인해 주세요';
  // 다른 계층의 구간에만 자동차 기준이 있어도 줄을 남겨 확인하게 한다.
  const compareCar = (compared: AssetTier[]) =>
    compareAsset(
      '자동차',
      carValue,
      compared.map(({ carKrw }) => carKrw),
      conditions?.hasVehicle == null
        ? { reason: '자동차 보유 여부를 저장하지 않았어요', missing: 'hasVehicle' }
        : { reason: '자동차가액을 저장하지 않았어요', missing: 'vehicleValueKrw' },
      '차 없음',
    );
  let car: Result | null = null;
  if (tiers.some(({ carKrw }) => carKrw !== null)) {
    car = compareCar(applied.filter((tier) => !isSilentOnCar(tier, applied)));
    // 적히지 않은 기준을 근거로 부적합이라고 하지는 않는다.
    if (car.status === INELIGIBLE) car = compareCar(applied);
  }
  if (car && conditions?.hasVehicle === false) car.mine = '차 없음';

  const isOver = (value: number | null, limit: number | null) =>
    value !== null && limit !== null && value > limit;
  const everyTierOver =
    applied.length > 0 &&
    applied.every(
      ({ totalAssetsKrw, carKrw }) =>
        isOver(totalValue, totalAssetsKrw) || isOver(carValue, carKrw),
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
  /** 비교할 수 없는 기준이 더 있어 적합이라고 할 수 없는지 */
  isOpen = false,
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
  if (allKnown && value <= lowest && !isOpen)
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
