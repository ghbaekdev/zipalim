import { hasPartner } from '../../household-profiles/lib/hasPartner.ts';
import type { HouseholdProfile } from '../../household-profiles/model/types';
import { MarriageStatus } from '../../household-profiles/model/types.ts';
import type { HousingFacts, SupplyTrack } from '../model/housingDetail';
import { HousingTarget, HousingTenure, TrackRequirement } from '../model/housingDetail.ts';
import type { AssessmentItem, MissingCondition } from '../model/housingNotice';
import { AssessmentKey } from '../model/housingNotice.ts';
import { missingForTarget } from './assessHousehold.ts';
import { assessHomeless, assessHousingNotice } from './assessHousingNotice.ts';
import {
  ELIGIBLE,
  eligible,
  INELIGIBLE,
  ineligible,
  UNKNOWN,
  unknown,
} from './assessmentResult.ts';
import { withBirthRelief } from './birthRelief.ts';
import { coverSmallHouseholds } from './coverSmallHouseholds.ts';
import { koreanTime } from './housingApplicationPeriod.ts';
import {
  meetsInTrack,
  meetsRequirement,
  meetsTrack,
  openSelfChecks,
  requirementsOf,
  requiresUnmarried,
} from './trackRequirements.ts';

export const TrackVerdict = {
  FITS: 'fits',
  CHECK: 'check',
  OTHER: 'other',
  BLOCKED: 'blocked',
  CLOSED: 'closed',
} as const;
export type TrackVerdict = (typeof TrackVerdict)[keyof typeof TrackVerdict];

export type TrackResult = {
  track: SupplyTrack;
  /** 접수가 끝났어도 내 가구가 해당하지 않으면 CLOSED가 아니라 OTHER다. */
  verdict: TrackVerdict;
  isClosed: boolean;
  items: AssessmentItem[];
  /** 내가 드는 가장 앞 단계의 이름과, 단계마다 내 가구의 한도 */
  stages: { label: string; limitKrw: number | null; mine: boolean }[];
};

type IncomeTier = HousingFacts['income'][number];
type AssetTier = HousingFacts['assets'][number];

const verdictOrder: TrackVerdict[] = [
  TrackVerdict.FITS,
  TrackVerdict.CHECK,
  TrackVerdict.BLOCKED,
  TrackVerdict.CLOSED,
  TrackVerdict.OTHER,
];

/** '기준 없음(일반공급)'처럼 기준이 없다고 적은 구간 */
export const isNone = ({ label }: { label: string }) => label.startsWith('기준 없음');
/** 총자산이 아니라 부동산 금액만 보는 구간 */
export const isProperty = ({ label }: { label: string }) => label.includes('부동산');

/**
 * 공급 유형마다 그 유형의 기준만으로 비교한다. 애매하면 신청할 수 있다고 하지 않는다.
 * 정정 중이라 접수일이 옛 값일 수 있으면 `now`를 null로 넘겨 끝났는지 따지지 않는다.
 */
export function assessSupplyTracks(
  facts: HousingFacts,
  tracks: SupplyTrack[],
  profile: HouseholdProfile,
  asOf: string,
  now: number | null,
  /** 출생 자녀가 있으면 소득 기준을 올리는 공고인지. `raisesIncomeForBirths`의 결과 */
  raisesIncome = false,
): TrackResult[] {
  // 유형으로 나누기 전의 표 전체를 보고 1·2인 금액을 채운다.
  const covered = { ...facts, income: coverSmallHouseholds(facts) };
  return tracks
    .map((track) => assessTrack(covered, track, tracks, profile, asOf, now, raisesIncome))
    .sort((a, b) => verdictOrder.indexOf(a.verdict) - verdictOrder.indexOf(b.verdict));
}

function assessTrack(
  facts: HousingFacts,
  track: SupplyTrack,
  tracks: SupplyTrack[],
  profile: HouseholdProfile,
  asOf: string,
  now: number | null,
  raisesIncome: boolean,
): TrackResult {
  const met = meetsTrack(track, profile, asOf);
  // 유형에 적힌 순서가 먼저 뽑는 순서다.
  const listed = track.incomeLabels.flatMap((name) =>
    facts.income.filter(({ label }) => label === name),
  );
  const income = withoutTrackName(listed, track.name);
  const trackFacts: HousingFacts = {
    ...facts,
    // 단계로 나눈 유형은 아래에서 따로 본다.
    raisesIncomeForBirths: false,
    income,
    assets: assetsOf(facts, track, tracks, profile),
    marriage: facts.marriage?.unmarriedRequired
      ? { ...facts.marriage, maxYears: null }
      : marriageRule(track, profile, asOf),
    subscriptionAccount: subscriptionRule(track),
  };
  const stages = judgeStages(trackFacts, profile, asOf);
  const mine = stages.find((stage) => stage.mine);
  const items = assessHousingNotice(trackFacts, profile, asOf).items.flatMap((item) => {
    switch (item.key) {
      case AssessmentKey.REGION:
        return [];
      case AssessmentKey.HOMELESS:
        return [{ ...item, ...homelessInTrack(trackFacts, track, profile, asOf) }];
      case AssessmentKey.TARGET:
        return targetItem(item, track, met, trackFacts, profile, asOf);
      case AssessmentKey.INCOME: {
        if (listed.length > 0 && listed.every(isNone)) return [];
        if (mine) return [incomeItem({ ...trackFacts, income: mine.tiers }, profile, asOf) ?? item];
        const judged = stages.length ? withoutStage(item) : item;
        return [raisesIncome ? withBirthRelief(judged, trackFacts, profile, asOf) : judged];
      }
      case AssessmentKey.TOTAL_ASSETS:
        return hasNoTotalLimit(trackFacts.assets) ? [] : [item];
      case AssessmentKey.SUBSCRIPTION:
        return [subscriptionItem(item, track, facts)];
      case AssessmentKey.MARRIAGE:
        return [trackFacts.marriage?.unmarriedRequired ? item : marriageItem(item, track, met)];
      default:
        return [item];
    }
  });
  const closesAt = koreanTime(track.closesAt ?? facts.application.closesAt, '23:59:59');
  const isClosed = now !== null && closesAt !== null && now > closesAt;
  return {
    track,
    verdict: verdictOf(track, met, items, profile, asOf, isClosed),
    isClosed,
    items,
    stages: stages.map(({ label, limitKrw, mine: isMine }) => ({ label, limitKrw, mine: isMine })),
  };
}

/** 공고가 청년도 뽑더라도 청년 유형이 아니면 세대 전체의 집을 본다. */
function homelessInTrack(
  facts: HousingFacts,
  track: SupplyTrack,
  profile: HouseholdProfile,
  asOf: string,
) {
  const isYouth = requirementsOf(track).includes(TrackRequirement.SINGLE_YOUTH);
  return assessHomeless(
    { ...facts, targetGroups: isYouth ? [HousingTarget.YOUTH] : [] },
    profile,
    asOf,
  );
}

function verdictOf(
  track: SupplyTrack,
  met: boolean | null,
  items: AssessmentItem[],
  profile: HouseholdProfile,
  asOf: string,
  isClosed: boolean,
): TrackVerdict {
  if (met === false) return TrackVerdict.OTHER;
  if (isClosed) return TrackVerdict.CLOSED;
  if (items.some(({ status }) => status === INELIGIBLE)) return TrackVerdict.BLOCKED;
  const isOpen =
    met === null ||
    // 거주지는 우선순위 지역일 수도 있어 공고 전체 결과에서는 빼지만, 여기서는 확인하게 한다.
    items.some(({ status }) => status === UNKNOWN) ||
    openSelfChecks(track, items, profile, asOf).length > 0;
  return isOpen ? TrackVerdict.CHECK : TrackVerdict.FITS;
}

/**
 * '생애최초 특별공급 우선공급'에서 유형 이름을 뺀다. 누가 신청하는지는 `requiresAny`로 따로 본다.
 * 단계 이름이 남지 않거나 비율만 다른 구간이 생기면 빠진 조건이 있을 수 있어 그대로 둔다.
 */
function withoutTrackName(tiers: IncomeTier[], trackName: string): IncomeTier[] {
  if (!trackName.endsWith('특별공급')) return tiers;
  const prefix = [trackName, '특별공급'].find((name) =>
    tiers.every(({ label }) => label.startsWith(`${name} `)),
  );
  if (!prefix) return tiers;
  const named = tiers.map((tier) => ({ ...tier, label: tier.label.slice(prefix.length).trim() }));
  const names = named.map(({ label }) => label.replace(/\d+(?:\.\d+)?\s*%/g, ''));
  return named.every(({ label }) => /^(?:우선|일반|추첨|\d순위)/.test(label)) &&
    new Set(names).size === names.length
    ? named
    : tiers;
}

/** 부동산 기준은 총자산과 비교하지 않는다. */
function assetsOf(
  { assets }: HousingFacts,
  track: SupplyTrack,
  tracks: SupplyTrack[],
  { housing_conditions: conditions }: HouseholdProfile,
): AssetTier[] {
  const own = assets.filter(({ label }) => track.assetLabels.includes(label));
  // 자녀가 있으면 더 높은 기준이 어느 유형에도 연결되지 않았을 수 있다.
  const isChildless = conditions?.children?.length === 0 && !conditions.pregnant;
  const forChildren =
    isChildless || !own.length || own.every(isNone)
      ? []
      : assets.filter(
          ({ label }) =>
            /출생|출산/.test(label) &&
            !tracks.some(({ assetLabels }) => assetLabels.includes(label)),
        );
  return [...own, ...forChildren].map((tier) =>
    isProperty(tier) ? { ...tier, totalAssetsKrw: null } : tier,
  );
}

/** 부동산만 보거나 '기준 없음'이라고 적어 총자산 기준이 없는 유형 */
function hasNoTotalLimit(tiers: AssetTier[]) {
  const rest = tiers.filter((tier) => !isProperty(tier));
  if (!rest.length) return tiers.length > 0;
  return (
    rest.some(isNone) &&
    rest.every(
      (tier) => tier.totalAssetsKrw === null && (isNone(tier) || /자동차/.test(tier.label)),
    )
  );
}

const coupleRequirements: TrackRequirement[] = [
  TrackRequirement.NEWLYWED,
  TrackRequirement.ENGAGED,
];

/** 자녀로 해당하는 가구에는 혼인 기간을 보지 않는다. */
function marriageRule(
  track: SupplyTrack,
  profile: HouseholdProfile,
  asOf: string,
): HousingFacts['marriage'] {
  const { maxMarriageYears: maxYears } = track;
  if (maxYears === null) return null;
  const requirements = requirementsOf(track);
  const isMet = requirements.some((item) => meetsInTrack(item, track, profile, asOf));
  const isMetByMarriage = requirements.some(
    (item) => coupleRequirements.includes(item) && meetsRequirement(item, profile, asOf, maxYears),
  );
  if (isMet && !isMetByMarriage) return null;
  return {
    maxYears,
    includesEngaged: requirements.includes(TrackRequirement.ENGAGED),
    unmarriedRequired: false,
  };
}

/** 자녀로 신청할 수도 있으면 혼인 기간이 지났다는 것만으로 부적합이라고 하지 않는다. */
const marriageItem = (
  item: AssessmentItem,
  { maxMarriageYears }: SupplyTrack,
  met: boolean | null,
): AssessmentItem =>
  item.status === INELIGIBLE && met === null
    ? {
        ...item,
        ...unknown(
          `혼인 ${maxMarriageYears}년이 지났어요. 6세 이하 자녀로 신청할 수 있는지 확인해 주세요`,
        ),
      }
    : item;

function subscriptionRule({ subscription }: SupplyTrack): HousingFacts['subscriptionAccount'] {
  if (!subscription) return { required: false, minPayments: null };
  // 기간도 횟수도 적지 않은 유형은 가입만 하면 된다. 기간만 있으면 비교할 수 없다.
  const { months, payments } = subscription;
  return { required: true, minPayments: payments ?? (months === null ? 0 : null) };
}

function subscriptionItem(
  item: AssessmentItem,
  { subscription }: SupplyTrack,
  { tenure }: HousingFacts,
): AssessmentItem {
  const { months = null, payments = null } = subscription ?? {};
  const terms = [months && `${months}개월`, payments && `${payments}회`].filter(Boolean);
  const requirement = terms.length ? `${terms.join(' · ')} 이상` : '가입';
  // 기간과 횟수가 없는 임대는 입주 전까지만 가입하면 되는 곳이 많다.
  const canJoinLater = tenure !== HousingTenure.SALE && months === null && payments === null;
  return item.status === INELIGIBLE && canJoinLater
    ? { ...item, ...unknown('언제까지 가입해야 하는지 공고에서 확인해 주세요'), requirement }
    : { ...item, requirement };
}

/** 답하면 가구 조건이 정해지는지 알아볼 때 쓰는 대상 계층 */
const targetOf: Partial<Record<TrackRequirement, HousingTarget>> = {
  [TrackRequirement.NEWLYWED]: HousingTarget.NEWLYWED,
  [TrackRequirement.ENGAGED]: HousingTarget.ENGAGED,
  [TrackRequirement.MARRIED]: HousingTarget.ENGAGED,
  [TrackRequirement.CHILD_UNDER_2]: HousingTarget.NEWBORN,
  [TrackRequirement.CHILD_UNDER_7]: HousingTarget.NEWBORN,
  [TrackRequirement.TWO_MINORS]: HousingTarget.MULTI_CHILD,
  [TrackRequirement.SINGLE_YOUTH]: HousingTarget.YOUTH,
  [TrackRequirement.SENIOR]: HousingTarget.SENIOR,
};

function targetItem(
  { key, label }: AssessmentItem,
  track: SupplyTrack,
  met: boolean | null,
  facts: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
): AssessmentItem[] {
  const requirements = requirementsOf(track);
  if (!requirements.length && met) return [];
  const names = requirements.join('·') || track.name;
  const requirement = names;
  if (met === false)
    return [{ key, label, ...ineligible(`${names}만 신청할 수 있어요`), requirement }];
  const results = requirements.map((item) => ({
    item,
    met: meetsInTrack(item, track, profile, asOf),
  }));
  const mine = results.flatMap((result) => (result.met ? [result.item] : [])).join('·');
  if (met) return [{ key, label, ...eligible(`${mine} 대상`), requirement, mine }];
  const missing = mine
    ? undefined
    : results
        .filter((result) => result.met === null)
        .map(({ item }): MissingCondition | undefined => {
          const target = targetOf[item];
          const answer = target && missingForTarget(target, facts, profile, asOf, true);
          if (answer || item !== TrackRequirement.NEWLYWED) return answer;
          // 혼인 기간이 지난 부부는 자녀를 답하면 정해질 수 있다.
          return profile.marriage_status === MarriageStatus.MARRIED
            ? missingForTarget(HousingTarget.NEWBORN, facts, profile, asOf, true)
            : undefined;
        })
        .find(Boolean);
  const subject = mine ? track.name : names;
  const mayTakeMarried =
    profile.marriage_status === MarriageStatus.MARRIED &&
    requirements.includes(TrackRequirement.SINGLE_YOUTH) &&
    !requiresUnmarried(track);
  if (mayTakeMarried)
    return [
      {
        key,
        label,
        ...unknown('기혼자도 신청할 수 있는지 공고문에서 확인해 주세요', missing),
        requirement: track.name,
      },
    ];
  return [
    { key, label, ...unknown(`${subject}에 해당하는지 확인해 주세요`, missing), requirement },
  ];
}

const incomeItem = (facts: HousingFacts, profile: HouseholdProfile, asOf: string) =>
  assessHousingNotice(facts, profile, asOf).items.find(({ key }) => key === AssessmentKey.INCOME);

/** 어느 단계에 드는지 모르면 한 단계의 한도를 내 기준처럼 보이지 않는다. */
const withoutStage = (item: AssessmentItem): AssessmentItem =>
  item.status === ELIGIBLE
    ? { ...item, reason: '소득 기준에 맞아요', requirement: undefined, comparison: undefined }
    : item;

/** 구간 이름에 적힌 뽑는 단계. '일반공급 전용면적 60㎡ 이하 추첨공급'처럼 여럿이면 마지막이다. */
const stageName = (label: string) =>
  isNone({ label })
    ? undefined
    : label
        .match(/(?:신생아\s*)?(?:우선|일반|추첨)공급(?:\s*\([^)]*\))?(?:\s*\d순위)?|\d순위/g)
        ?.at(-1);

type Stage = TrackResult['stages'][number] & { tiers: IncomeTier[] };

/** 단계 이름이 없는 구간이 있으면 단계로 나눌 수 없어 비운다. */
function judgeStages(facts: HousingFacts, profile: HouseholdProfile, asOf: string): Stage[] {
  const groups = new Map<string, IncomeTier[]>();
  for (const tier of facts.income) {
    const name = stageName(tier.label);
    if (!name) return [];
    groups.set(name, [...(groups.get(name) ?? []), tier]);
  }
  const stages = [...groups].map(([label, tiers]) => ({ label, tiers }));
  const answers = dualAnswers(profile);
  const indexes = answers.map((answer) => firstStage(stages, facts, answer, asOf));
  // 맞벌이인지에 따라 단계가 달라지면 어느 단계라고 하지 않는다.
  const [mine] = indexes.every((index) => index === indexes[0]) ? indexes : [null];
  return stages.map((stage, index) => ({
    ...stage,
    limitKrw: myLimit({ ...facts, income: stage.tiers }, answers, asOf),
    mine: index === mine,
  }));
}

/** 맞벌이인지 답하지 않았으면 두 답을 모두 넣어 본다. 혼자면 맞벌이가 아니다. */
function dualAnswers(profile: HouseholdProfile): HouseholdProfile[] {
  const { marriage_status: status, housing_conditions: conditions } = profile;
  const duals =
    conditions?.dualIncome != null
      ? [conditions.dualIncome]
      : status === MarriageStatus.OTHER
        ? [false]
        : [true, false];
  return duals.map((dualIncome) => ({
    ...profile,
    housing_conditions: { ...conditions, dualIncome },
  }));
}

/** 소득이 드는 가장 앞 단계의 순서. 앞에 확인할 수 없는 단계가 있으면 null */
function firstStage(
  stages: Pick<Stage, 'label' | 'tiers'>[],
  facts: HousingFacts,
  profile: HouseholdProfile,
  asOf: string,
) {
  for (const [index, { label, tiers }] of stages.entries()) {
    if (
      label.includes('신생아') &&
      meetsRequirement(TrackRequirement.CHILD_UNDER_2, profile, asOf, null) === false
    )
      continue;
    // 청약통장 순위는 판정하지 않는다.
    if (label.includes('순위자')) return null;
    const status = incomeItem({ ...facts, income: tiers }, profile, asOf)?.status;
    if (status === ELIGIBLE) return index;
    if (status !== INELIGIBLE) return null;
  }
  return null;
}

/** 이 단계에서 내 가구의 한도. 맞벌이나 태아에 따라 달라질 수 있으면 null */
function myLimit(facts: HousingFacts, answers: HouseholdProfile[], asOf: string) {
  const limits = answers.flatMap((answer) => {
    const { household_size: size, housing_conditions: conditions } = answer;
    if (size === null || (size === 1 && hasPartner(answer.marriage_status))) return [null];
    return (conditions?.pregnant ? [size, size + 1] : [size]).map((household_size) => {
      // 소득을 저장하지 않았어도 한도는 알 수 있게 가장 낮은 소득으로 비교한다.
      const lowest = { ...conditions, assessedHouseholdIncomeKrw: 0 };
      const item = incomeItem(
        facts,
        { ...answer, household_size, housing_conditions: lowest },
        asOf,
      );
      return item?.comparison?.limit ?? null;
    });
  });
  return limits.every((limit) => limit === limits[0]) ? (limits[0] ?? null) : null;
}
