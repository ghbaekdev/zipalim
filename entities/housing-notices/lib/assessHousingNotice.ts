import type { HouseholdProfile } from '../../household-profiles/model/types';
import { HomeOwnership } from '../../household-profiles/model/types.ts';
import type { HousingFacts } from '../model/housingDetail';
import type { AssessmentItem, HousingAssessment } from '../model/housingNotice';
import { AssessmentKey } from '../model/housingNotice.ts';
import { assessAssets } from './assessAssets.ts';
import {
  assessAge,
  assessMarriage,
  assessTarget,
  leavesFamilyHome,
  mayApplyAsYouth,
  takesYouth,
} from './assessHousehold.ts';
import { assessIncome } from './assessIncome.ts';
import type { Result } from './assessmentResult';
import {
  ELIGIBLE,
  eligible,
  INELIGIBLE,
  ineligible,
  UNKNOWN,
  unknown,
} from './assessmentResult.ts';
import { withBirthRelief } from './birthRelief.ts';
import { matchNoticeRegions } from './matchNoticeRegions.ts';
import { matchResidence, ResidenceMatch, shortProvince } from './matchResidence.ts';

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
    ['homeless', '무주택', assessHomeless(facts, profile, asOf)],
    ['income', '소득', assessIncomeWithBirths(facts, profile, asOf)],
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
  const counted = items.filter(({ key }) => key !== AssessmentKey.RESIDENCE);
  const status =
    [INELIGIBLE, UNKNOWN].find((value) => counted.some((item) => item.status === value)) ??
    ELIGIBLE;
  return { status, items };
}

function assessIncomeWithBirths(facts: HousingFacts, profile: HouseholdProfile, asOf: string) {
  const result = assessIncome(facts, profile, asOf);
  return result && facts.raisesIncomeForBirths
    ? withBirthRelief(result, facts, profile, asOf)
    : result;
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

/** 청년은 본인만, 예비부부는 결혼해서 이룰 세대만 보는 공고가 많아 가족 집만으로는 부적합이라고 하지 않는다. */
export function assessHomeless(
  facts: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
): Result | null {
  const { homelessRequired } = facts;
  if (homelessRequired === false) return null;
  const household = profile.housing_conditions?.householdHomeOwnership;
  if (homelessRequired === null)
    return household === HomeOwnership.NOT_OWNED
      ? { ...eligible('무주택'), mine: '무주택' }
      : unknown(
          '무주택 요건을 공고에서 확인해 주세요',
          household === HomeOwnership.OWNED ? undefined : 'householdHomeOwnership',
        );
  const requirement = homelessRequirement(facts);
  if (household === HomeOwnership.NOT_OWNED)
    return { ...eligible(requirement), requirement, mine: '무주택' };
  if (household === HomeOwnership.OWNED) {
    const own = profile.housing_conditions?.applicantHomeOwnership;
    const mine = own === HomeOwnership.OWNED ? '내 집 있음' : undefined;
    if (!mine && mayApplyAsYouth(facts, profile, asOf))
      return own === HomeOwnership.NOT_OWNED
        ? {
            ...unknown('본인 집만 보는 공고도 있어요. 공고문의 무주택 기준을 확인해 주세요'),
            requirement,
            mine: '가족 집 있음',
          }
        : {
            ...unknown(
              '본인 명의 집이 없으면 신청할 수 있는 공고도 있어요. 공고문에서 확인해 주세요',
              'applicantHomeOwnership',
            ),
            requirement,
            mine: '세대에 주택 있음',
          };
    if (leavesFamilyHome(profile))
      return {
        ...unknown('결혼해서 이룰 세대만 보는 공고도 있어요. 공고문의 무주택 기준을 확인해 주세요'),
        requirement,
        mine: '가족 집 있음',
      };
    return {
      ...ineligible(
        takesYouth(facts) ? '집이 없어야 신청할 수 있어요' : '무주택 세대만 신청할 수 있어요',
      ),
      requirement,
      mine: mine ?? '주택 있음',
    };
  }
  return {
    ...unknown(`${requirement}인지 확인해 주세요`, 'householdHomeOwnership'),
    requirement,
  };
}

export const homelessRequirement = (facts: Pick<HousingFacts, 'targetGroups'>) =>
  takesYouth(facts) ? '무주택' : '세대원 모두 무주택';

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
  if (match === ResidenceMatch.MISSING)
    return {
      ...(province
        ? unknown('사는 시·군·구를 저장하지 않았어요', 'applicant_residence_district')
        : unknown('사는 곳을 저장하지 않았어요', 'applicant_residence_province')),
      requirement,
      ...(province && { mine: shortProvince(province) }),
    };
  const mine = [province && shortProvince(province), district].filter(Boolean).join(' ');
  return match === ResidenceMatch.MATCH
    ? { ...eligible(`${mine} 거주`), requirement, mine }
    : { ...unknown('우선 조건일 수 있어요. 공고문에서 확인해 주세요'), requirement, mine };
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
