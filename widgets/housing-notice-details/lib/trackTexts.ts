import type { TrackResult } from '@/entities/housing-notices/lib/assessSupplyTracks';
import type { HousingFacts, SupplyTrack } from '@/entities/housing-notices/model/housingDetail';

import {
  isNone,
  isProperty,
  TrackVerdict,
} from '../../../entities/housing-notices/lib/assessSupplyTracks.ts';
import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import { requirementsOf } from '../../../entities/housing-notices/lib/trackRequirements.ts';
import { TrackRequirement } from '../../../entities/housing-notices/model/housingDetail.ts';
import {
  AssessmentKey,
  AssessmentStatus,
} from '../../../entities/housing-notices/model/housingNotice.ts';

/** 한 유형의 결과와, 우리가 비교하지 못해 직접 확인할 조건 */
export type TrackMatch = TrackResult & {
  checks: string[];
  /** '99세대', '두 면적 합쳐 99세대'. 모르면 null */
  units: string | null;
};

/** 우리가 비교하지 못해 유형에서 직접 확인할 조건. 부동산 금액 기준을 먼저 둔다. */
export function trackChecks(
  track: SupplyTrack,
  /** `openSelfChecks`가 고른 조건 */
  open: string[],
  { assets }: Pick<HousingFacts, 'assets'>,
  tracks: SupplyTrack[],
): string[] {
  const limits = propertyLimits(track, assets, tracks);
  if (!limits.length) return open;
  const text = propertyText(limits);
  if (text) return [text, ...open];
  const stated = track.selfChecks.filter((check) => check.includes('부동산'));
  return [...(stated.length ? stated : ['부동산 금액 기준을 공고에서 확인해 주세요']), ...open];
}

const FOR_CHILDREN = /\(([^)]*(?:출생|출산)[^)]*)\)/;

/** 유형의 부동산 기준. 자녀가 있을 때의 기준은 어느 유형에도 연결되지 않았으면 함께 적는다. */
function propertyLimits(
  { assetLabels }: SupplyTrack,
  assets: HousingFacts['assets'],
  tracks: SupplyTrack[],
) {
  const own = assetLabels.filter((label) => isProperty({ label }));
  if (!own.length) return [];
  const forChildren = assets.flatMap(({ label }) =>
    isProperty({ label }) &&
    FOR_CHILDREN.test(label) &&
    !tracks.some((other) => other.assetLabels.includes(label))
      ? [label]
      : [],
  );
  return [...own, ...forChildren].map((label) => {
    const thousands = label.match(/부동산\s*([\d,]+)\s*천\s*원/)?.[1];
    return {
      children: label.match(FOR_CHILDREN)?.[1].replace(/\s등$/, '') ?? null,
      amount: thousands ? formatKrw(Number(thousands.replaceAll(',', '')) * 1000) : null,
    };
  });
}

function propertyText(limits: ReturnType<typeof propertyLimits>) {
  const base = limits.find(({ children, amount }) => children === null && amount);
  if (!base) return null;
  const forChildren = limits.flatMap(({ children, amount }) =>
    children && amount ? [`${children}이면 ${amount}`] : [],
  );
  const text = `부동산(건물+토지)이 ${base.amount} 이하여야 해요`;
  return forChildren.length ? `${text}. ${forChildren.join(', ')} 이하예요` : text;
}

/** 고르는 줄에 쓰는 결과. 확인 필요이면 무엇을 확인할지 적는다. */
export function trackLine({ verdict, items }: TrackResult, checks: string[]): string {
  const labels = (status: AssessmentStatus) =>
    items.flatMap((item) => (item.status === status ? [item.label] : [])).join('·');
  const remaining = checks.length ? [`직접 확인할 조건 ${checks.length}개`] : [];
  switch (verdict) {
    case TrackVerdict.FITS:
      return ['신청할 수 있어 보여요', ...remaining].join(' · ');
    case TrackVerdict.CLOSED:
      return '접수 종료';
    case TrackVerdict.BLOCKED:
      return `${labels(AssessmentStatus.INELIGIBLE)} 조건이 맞지 않아요`;
    default: {
      const unknown = labels(AssessmentStatus.UNKNOWN);
      const parts = [...(unknown ? [`${unknown} 확인 필요`] : []), ...remaining];
      return parts.join(' · ') || '공고에서 확인 필요';
    }
  }
}

/** 소득이나 총자산을 보지 않는다고 공고에 적힌 유형. 적지 않았으면 null */
export function noLimitText({ track, items }: TrackResult): string | null {
  const isCompared = (key: AssessmentKey) => items.some((item) => item.key === key);
  const { incomeLabels, assetLabels } = track;
  const noIncome =
    incomeLabels.length > 0 &&
    incomeLabels.every((label) => isNone({ label })) &&
    !isCompared(AssessmentKey.INCOME);
  const noAssets =
    assetLabels.some((label) => isNone({ label })) &&
    !assetLabels.some((label) => isProperty({ label })) &&
    !isCompared(AssessmentKey.TOTAL_ASSETS);
  // 자동차 기준은 따로 있을 수 있어 자산 기준이 모두 없다고 하지 않는다.
  const assets = isCompared(AssessmentKey.CAR) ? '총자산' : '자산';
  const names = [...(noIncome ? ['소득'] : []), ...(noAssets ? [assets] : [])];
  return names.length ? `${names.join('·')} 기준 없음` : null;
}

/** 내 가구가 해당하지 않는 유형에 필요한 조건 */
export function trackNeeds(track: SupplyTrack): string[] {
  const { name, requiresAny, selfChecks } = track;
  // 사전청약 당첨자나 협의양도인도 '기관 추천'으로 묶여 있어, 적힌 말이 있으면 그 말을 쓴다.
  const groups = requirementsOf(track).filter(
    (item) =>
      item !== TrackRequirement.REFERRAL || (!selfChecks.length && requiresAny.includes(item)),
  );
  const needs = [...(groups.length ? [`${groups.join('·')} 대상이에요`] : []), ...selfChecks];
  return needs.length ? needs : [`${name}만 신청할 수 있어요`];
}
