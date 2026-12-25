import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile } from '../../household-profiles/model/types';
import { EmploymentStatus, MarriageStatus } from '../../household-profiles/model/types.ts';
import type { SupplyTrack } from '../model/housingDetail';
import { HousingTarget, TrackRequirement } from '../model/housingDetail.ts';
import type { AssessmentItem } from '../model/housingNotice';
import { AssessmentKey } from '../model/housingNotice.ts';
import { addYears, coupleInAgeRange, inTarget, SENIOR } from './assessHousehold.ts';
import { ELIGIBLE } from './assessmentResult.ts';

const {
  NEWLYWED,
  ENGAGED,
  SINGLE_PARENT,
  CHILD_UNDER_7,
  CHILD_UNDER_2,
  TWO_MINORS,
  MARRIED,
  UNMARRIED_CHILD,
  SINGLE_YOUTH,
  SUPPORTS_PARENTS,
  REFERRAL,
} = TrackRequirement;

/** 유형 이름에만 적히고 `requiresAny`에서 빠진 가구 조건을 더한다. 이미 게시한 자료에 있다. */
export function requirementsOf({
  name,
  requiresAny,
}: Pick<SupplyTrack, 'name' | 'requiresAny'>): TrackRequirement[] {
  // 당첨자가 아니면 다른 가구 조건에 맞아도 신청할 수 없다.
  if (name.includes('사전청약')) return [REFERRAL];
  const group = name.replace(/청년\s*안심\s*주택|자립준비\s*청년/g, '');
  const namesYouth = /청년|대학생/.test(group) && !requiresAny.includes(SINGLE_YOUTH);
  const namesNewlywed = group.includes('신혼') && !requiresAny.length;
  return [
    ...requiresAny,
    ...(namesYouth ? [SINGLE_YOUTH] : []),
    ...(namesNewlywed ? [NEWLYWED, ENGAGED] : []),
  ];
}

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

/** 태아까지 세어 `count`명 이상인지 */
function hasChildrenAfter(conditions: Conditions, since: string, count: number) {
  const { min, max } = countBornAfter(conditions, since);
  if (min + (conditions?.pregnant ? 1 : 0) >= count) return true;
  const isUnknown = !conditions?.children || conditions.pregnant == null;
  return isUnknown || max + (conditions.pregnant ? 1 : 0) >= count ? null : false;
}

/** 저장한 조건이 유형의 가구 조건에 맞는지. 답하지 않았거나 경계면 null */
export function meetsRequirement(
  requirement: TrackRequirement,
  profile: HouseholdProfile,
  asOf: string,
  maxMarriageYears: number | null,
): boolean | null {
  const { marriage_status: status, housing_conditions: conditions } = profile;
  const rules = { marriage: { maxYears: maxMarriageYears, includesEngaged: null }, ageRange: null };
  switch (requirement) {
    case NEWLYWED:
      return inTarget(HousingTarget.NEWLYWED, rules, profile, asOf);
    case ENGAGED:
      return inTarget(HousingTarget.ENGAGED, rules, profile, asOf);
    case MARRIED:
      return status === null ? null : status === MarriageStatus.MARRIED;
    case SINGLE_PARENT:
      if (hasPartner(status)) return false;
      // 한부모가족으로 인정받는지는 묻지 않아 자녀가 없을 때만 확실하다.
      return conditions?.children?.length === 0 && conditions.pregnant === false ? false : null;
    case CHILD_UNDER_7:
      return hasChildrenAfter(conditions, addYears(asOf, -7), 1);
    case CHILD_UNDER_2:
      return inTarget(HousingTarget.NEWBORN, rules, profile, asOf);
    case TWO_MINORS:
      return hasChildrenAfter(conditions, addYears(asOf, -19), 2);
    case UNMARRIED_CHILD:
      if (countBornAfter(conditions, addYears(asOf, -19)).min > 0) return true;
      return conditions?.children?.length === 0 && conditions.pregnant === false ? false : null;
    case SINGLE_YOUTH:
      if (status === MarriageStatus.MARRIED) return false;
      return inTarget(HousingTarget.YOUTH, rules, profile, asOf);
    case TrackRequirement.SENIOR:
      return coupleInAgeRange(profile, SENIOR, asOf);
    case SUPPORTS_PARENTS:
    case REFERRAL:
      // 묻지 않는 조건이다. 드물어서 없는 것으로 보고 "다른 유형"에 넣는다.
      return false;
  }
}

/** '혼인 7년 이내이거나 6세 이하 자녀'처럼 신혼부부의 다른 조건으로 자녀를 적은 문장 */
const CHILD_INSTEAD = /혼인.*\d+년 이내(?:이거나|\s*또는).*(?<!\d)6세 이하.*자녀/;

/**
 * 유형에 적힌 말까지 보고 가구 조건에 맞는지 정한다. 혼인 기간이 지난 부부도 6세 이하 자녀가 있으면
 * 받는 공고가 많다. 유형이 그렇게 적었으면 해당하고, 적지 않았으면 해당하지 않는다고 하지 않는다.
 */
export function meetsInTrack(
  requirement: TrackRequirement,
  track: Pick<SupplyTrack, 'maxMarriageYears' | 'selfChecks'>,
  profile: HouseholdProfile,
  asOf: string,
): boolean | null {
  const { maxMarriageYears, selfChecks } = track;
  const met = meetsRequirement(requirement, profile, asOf, maxMarriageYears);
  if (
    requirement !== NEWLYWED ||
    met ||
    maxMarriageYears === null ||
    profile.marriage_status !== MarriageStatus.MARRIED
  )
    return met;
  const hasChild = meetsRequirement(CHILD_UNDER_7, profile, asOf, null);
  if (hasChild === false) return met;
  const isStated = selfChecks.some(
    (text) => !text.startsWith('한부모가족은') && CHILD_INSTEAD.test(text),
  );
  return hasChild && isStated ? true : null;
}

/** 이름에 적힌 자격과 그것을 나타내는 가구 조건. 우리가 확인할 수 없으면 null */
const nameQualifications: [RegExp, TrackRequirement | null][] = [
  [/다자녀/, TWO_MINORS],
  [/신생아/, CHILD_UNDER_2],
  [/한부모/, SINGLE_PARENT],
  [/고령자/, TrackRequirement.SENIOR],
  [/노부모/, SUPPORTS_PARENTS],
  [/추천|유공자|보훈|장애인|철거민|균형발전|협의양도|북한이탈|자립준비/, REFERRAL],
  [/생애최초|주거약자/, null],
];

/** 이름에 적혔지만 `requiresAny`로는 알 수 없는 자격이 있는지. 맞으면 true */
function meetsName(name: string, requirements: TrackRequirement[], profile: HouseholdProfile) {
  const conditions = profile.housing_conditions;
  if (/수급|차상위/.test(name) && !requirements.length)
    return conditions?.lowIncomeEligible === false ? false : null;
  if (
    name.includes('대학생') &&
    !name.includes('청년') &&
    conditions?.employmentStatus !== EmploymentStatus.STUDENT
  )
    return null;
  const isUnclear = nameQualifications.some(
    ([word, requirement]) =>
      word.test(name) && !(requirement && requirements.includes(requirement)),
  );
  return isUnclear ? null : true;
}

/** 이 유형의 가구 조건에 해당하는지. 하나라도 맞으면 되고, 가구 조건이 없으면 true */
export function meetsTrack(
  track: Pick<SupplyTrack, 'name' | 'requiresAny' | 'maxMarriageYears' | 'selfChecks'>,
  profile: HouseholdProfile,
  asOf: string,
): boolean | null {
  const requirements = requirementsOf(track);
  const met = requirements.map((requirement) => meetsInTrack(requirement, track, profile, asOf));
  if (met.length && met.every((result) => result === false)) return false;
  const isMet = !met.length || met.includes(true);
  const named = meetsName(track.name, requirements, profile);
  return isMet || named === false ? named : null;
}

/** 우리가 묻지 않아 화면에 늘 남겨야 하는 조건 */
const NEVER_ASKED =
  /과거|최근|저축액|소득세|소유 사실|소유한 적|피부양|직계|세대주|거주|근무|재직|증명서|주거약자|장애인/;
/** 뽑는 순서나 신청하는 방법을 알려주는 말. 신청 자격이 아니다. */
const GUIDANCE = /우선공급\s*(?:단계|\d+%)[은는]|1순위[은는]|순위가 정해져요|1명만 대표로 신청/;
const CAR_BAN = /소유하고 있으면 안|소유하지 않|보유하지 않|없어야/;

/** '한부모가족은 …'처럼 한 가구에만 걸리는 문장이 내게도 걸릴 수 있는지. 가구로 정할 수 없으면 undefined */
function mayBeForMe(text: string, profile: HouseholdProfile, asOf: string) {
  if (/^한부모가족은/.test(text))
    return meetsRequirement(SINGLE_PARENT, profile, asOf, null) !== false;
  if (/^예비신혼부부는/.test(text)) return meetsRequirement(ENGAGED, profile, asOf, null) !== false;
  // 신혼부부라면 적힌 내용까지 본다.
  if (
    /^신혼부부는/.test(text) &&
    [NEWLYWED, ENGAGED].every((item) => meetsRequirement(item, profile, asOf, null) === false)
  )
    return false;
  if (/^1인 가구는/.test(text))
    return profile.household_size === null || profile.household_size === 1;
  return undefined;
}

/** 이미 비교해 맞는 것이 확실한 조건을 되풀이한 문장인지. 비교하지 못했으면 아니다. */
function repeatsMetCondition(
  text: string,
  track: SupplyTrack,
  items: AssessmentItem[],
  profile: HouseholdProfile,
  asOf: string,
) {
  const conditions = profile.housing_conditions;
  const meets = (requirement: TrackRequirement) =>
    meetsRequirement(requirement, profile, asOf, track.maxMarriageYears) === true;
  const isEligible = (key: AssessmentKey) =>
    items.some((item) => item.key === key && item.status === ELIGIBLE);

  if (text.includes('혼인 중이 아니')) return profile.marriage_status === MarriageStatus.OTHER;
  if (/혼인.*\d+년 이내/.test(text))
    return (
      (track.maxMarriageYears !== null && meets(NEWLYWED)) ||
      (/6세 이하 자녀/.test(text) && meets(CHILD_UNDER_7))
    );
  if (/자녀.*있어야/.test(text)) {
    if (/2명 이상/.test(text)) return /19세 미만|미성년/.test(text) && meets(TWO_MINORS);
    if (/(?<!\d)2세 미만/.test(text)) return meets(CHILD_UNDER_2);
    return /(?<!\d)6세 이하/.test(text) && meets(CHILD_UNDER_7);
  }
  const age = text.match(/^만 (\d+)세 이상(?: (?:만 )?(\d+)세 이하)?(?:이어야|여야) 해요$/);
  if (age) {
    const range = { min: Number(age[1]), max: age[2] ? Number(age[2]) : null };
    return coupleInAgeRange(profile, range, asOf) === true;
  }
  if (text.includes('자동차'))
    return (
      conditions?.hasVehicle === false || (!CAR_BAN.test(text) && isEligible(AssessmentKey.CAR))
    );
  if (/(?:청약통장|청약종합저축|청약저축).*(?:가입|납입)/.test(text)) {
    const payments = text.match(/(\d+)회/)?.[1];
    if (!payments && /\d+\s*(?:개월|년)/.test(text)) return false;
    return (
      conditions?.hasHousingSubscription === true &&
      (!payments || (conditions.subscriptionPayments ?? 0) >= Number(payments))
    );
  }
  return (
    /무주택(?:이어야|자여야|세대여야|세대구성원이어야)/.test(text) &&
    isEligible(AssessmentKey.HOMELESS)
  );
}

/** 유형의 직접 확인할 조건 중 결과를 "확인 필요"로 만드는 것. 알아보지 못한 문장도 넣는다. */
export function openSelfChecks(
  track: SupplyTrack,
  items: AssessmentItem[],
  profile: HouseholdProfile,
  asOf: string,
) {
  return track.selfChecks.filter(
    (text) =>
      !text.includes('부동산') &&
      !GUIDANCE.test(text) &&
      (mayBeForMe(text, profile, asOf) ??
        (NEVER_ASKED.test(text) || !repeatsMetCondition(text, track, items, profile, asOf))),
  );
}
