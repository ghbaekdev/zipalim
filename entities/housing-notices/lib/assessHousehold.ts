import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile } from '../../household-profiles/model/types';
import {
  EmploymentStatus,
  HomeOwnership,
  MarriageStatus,
} from '../../household-profiles/model/types.ts';
import type { HousingFacts } from '../model/housingDetail';
import { HousingTarget } from '../model/housingDetail.ts';
import type { MissingCondition } from '../model/housingNotice';
import type { Result } from './assessmentResult';
import { eligible, ineligible, unknown } from './assessmentResult.ts';
import { hasChildrenAfter } from './childrenBornAfter.ts';

/** 대상 계층을 정할 때 보는 공고의 요건 */
export type TargetRules = Pick<HousingFacts, 'marriage' | 'ageRange'>;

type Range = { min: number | null; max: number | null };

// 공고가 기준을 밝히지 않았을 때 쓰는 흔한 기준. 적합의 근거로만 쓰고 부적합의 근거로는 쓰지 않는다.
const NEWLYWED_YEARS = 7;
export const YOUTH = { min: 19, max: 39 };
export const SENIOR = { min: 65, max: null };
export const newlywedTargets: HousingTarget[] = [HousingTarget.NEWLYWED, HousingTarget.ENGAGED];

const youthTargets: HousingTarget[] = [
  HousingTarget.YOUTH,
  HousingTarget.STUDENT,
  HousingTarget.CARE_LEAVER,
];

/** 청년을 뽑는 공고인지. 청년은 세대원이 아니라 본인만 무주택이면 되는 곳이 많다. */
export const takesYouth = ({ targetGroups }: Pick<HousingFacts, 'targetGroups'>) =>
  targetGroups.some((target) => youthTargets.includes(target));

/** 청년으로 신청할 수도 있는 사람인지. 기혼이거나 공고의 나이 밖이면 아니다. */
export const mayApplyAsYouth = (facts: HousingFacts, profile: HouseholdProfile, asOf: string) =>
  takesYouth(facts) &&
  profile.marriage_status !== MarriageStatus.MARRIED &&
  inTarget(HousingTarget.YOUTH, facts, profile, asOf) !== false;

/** 결혼하면 나올 세대에만 집이 있는 예비부부인지. 결혼해서 이룰 세대를 보는 공고가 많다. */
export const leavesFamilyHome = (profile: HouseholdProfile) =>
  profile.marriage_status === MarriageStatus.PROSPECTIVE &&
  profile.housing_conditions?.applicantHomeOwnership === HomeOwnership.NOT_OWNED;

/** 신혼부부·예비신혼부부만 신청하는 공고. 대상을 모르면 false */
export function isNewlywedsOnly(targetGroups: HousingTarget[]) {
  return (
    targetGroups.length > 0 && targetGroups.every((target) => newlywedTargets.includes(target))
  );
}

export const addYears = (date: string, years: number) =>
  `${Number(date.slice(0, 4)) + years}${date.slice(4)}`;

/** 태어난 해만 알아서 만 나이는 1년 범위다. 범위가 경계에 걸치면 null */
export function inAgeRange(birthYear: number | undefined, { min, max }: Range, asOf: string) {
  if (birthYear === undefined) return null;
  const oldest = Number(asOf.slice(0, 4)) - birthYear;
  const youngest = oldest - 1;
  if ((min !== null && oldest < min) || (max !== null && youngest > max)) return false;
  return (min === null || youngest >= min) && (max === null || oldest <= max) ? true : null;
}

export function birthYears(profile: HouseholdProfile) {
  const conditions = profile.housing_conditions;
  return [
    conditions?.applicantBirthYear ?? undefined,
    ...(hasPartner(profile.marriage_status) ? [conditions?.partnerBirthYear ?? undefined] : []),
  ];
}

/** 본인이나 배우자 중 한 명이라도 나이 안이면 true, 모두 밖이면 false */
export function coupleInAgeRange(profile: HouseholdProfile, range: Range, asOf: string) {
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

export function assessAge(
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

/**
 * 혼인 기간은 지났지만 6세 이하 자녀가 있거나 있을 수 있는 부부인지. 그런 부부도 신혼부부로 받는
 * 공고가 많은데 `facts`에는 혼인 기간만 있어, 부적합이라고 하지 않는다.
 */
function mayApplyByChild(
  marriage: HousingFacts['marriage'],
  profile: HouseholdProfile,
  asOf: string,
) {
  if (profile.marriage_status !== MarriageStatus.MARRIED || marriage?.maxYears == null)
    return false;
  return (
    marriedWithin(profile, marriage.maxYears, asOf) === false &&
    hasChildrenAfter(profile.housing_conditions, addYears(asOf, -7), 1) !== false
  );
}

/** 자녀가 있는지 정하려면 더 답해야 하는 조건 */
function missingChildAnswer({
  housing_conditions: conditions,
}: HouseholdProfile): MissingCondition | undefined {
  if (!conditions?.children || conditions.children.some(({ bornOn }) => !bornOn)) return 'children';
  return !conditions.children.length && conditions.pregnant == null ? 'pregnant' : undefined;
}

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

export function assessMarriage(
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
  if (mayApplyByChild(marriage, profile, asOf))
    return unknown(
      `혼인 ${maxYears}년이 지났어요. 6세 이하 자녀로 신청할 수 있는지 확인해 주세요`,
      missingChildAnswer(profile),
    );
  return isNewlywedsOnly(targetGroups)
    ? ineligible(`혼인 ${maxYears}년 이내만 신청할 수 있어요`)
    : unknown(`혼인 ${maxYears}년이 지났어요. 다른 대상에 해당하는지 확인해 주세요`);
}

/** 공고의 나이 요건으로 판정한다. 공고에 없으면 흔한 기준 밖이어도 null */
function inTargetAge(
  { ageRange }: TargetRules,
  usual: Range,
  profile: HouseholdProfile,
  asOf: string,
) {
  if (ageRange && (ageRange.min !== null || ageRange.max !== null))
    return coupleInAgeRange(profile, ageRange, asOf);
  return coupleInAgeRange(profile, usual, asOf) || null;
}

/** 대상 계층에 해당하면 true, 아니면 false, 조건이 비었거나 경계면 null */
export function inTarget(
  target: HousingTarget,
  facts: TargetRules,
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

/** 신혼부부나 예비신혼부부에 해당하는지. 예비부부를 받지 않는 공고의 예비부부는 해당하지 않는다. */
export function isNewlywed(facts: HousingFacts, profile: HouseholdProfile, asOf: string) {
  const newlywed = inTarget(HousingTarget.NEWLYWED, facts, profile, asOf);
  if (newlywed !== null) return newlywed;
  return inTarget(HousingTarget.ENGAGED, facts, profile, asOf) || null;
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
export function missingForTarget(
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

export function assessTarget(facts: HousingFacts, profile: HouseholdProfile, asOf: string): Result {
  const { targetGroups } = facts;
  const names = targetGroups.join('·');
  const requirement = names
    ? targetGroups.slice(0, 2).join('·') +
      (targetGroups.length > 2 ? ` 외 ${targetGroups.length - 2}개` : '')
    : undefined;
  const matched = targetGroups.filter((target) => inTarget(target, facts, profile, asOf));
  if (matched.length)
    return { ...eligible(`${matched.join('·')} 대상`), requirement, mine: matched.join('·') };
  const decidable = targetGroups.filter((target) => !undecidableTargets.includes(target));
  const open = decidable.filter((target) => inTarget(target, facts, profile, asOf) === null);
  const hasOther = targetGroups.includes(HousingTarget.OTHER);
  const byChild =
    targetGroups.includes(HousingTarget.NEWLYWED) && mayApplyByChild(facts.marriage, profile, asOf);
  if (!decidable.length || hasOther || open.length || byChild) {
    const [missing = byChild ? missingChildAnswer(profile) : undefined] = targetGroups.flatMap(
      (target) => {
        const canReject = !hasOther && open.every((other) => other === target);
        return missingForTarget(target, facts, profile, asOf, canReject) ?? [];
      },
    );
    const reason = names
      ? `${names} 중 해당하는지 확인해 주세요`
      : '신청 대상을 공고에서 확인해 주세요';
    return { ...unknown(reason, missing), requirement };
  }
  return { ...ineligible(`${names}만 신청할 수 있어요`), requirement };
}
