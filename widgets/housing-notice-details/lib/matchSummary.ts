import type {
  AssessmentItem,
  HousingAssessment,
} from '@/entities/housing-notices/model/housingNotice';

import { formatManwon } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import {
  AssessmentKey,
  AssessmentStatus,
} from '../../../entities/housing-notices/model/housingNotice.ts';
import { MatchTone } from '../../../entities/housing-notices/model/noticeMatch.ts';

/** 맞지 않는 항목이 있을 때의 한 줄 */
export const BLOCKED_HEADLINE = '내 조건과 맞지 않는 항목이 있어요';

export const MatchAction = {
  ALERT: 'alert',
  INPUT: 'input',
  SOURCE: 'source',
  OTHERS: 'others',
} as const;

export type MatchSummary = {
  tone: MatchTone;
  title: string;
  description: string;
  /** 머리의 내 조건 한 줄 */
  headline: string;
  action:
    | { kind: typeof MatchAction.ALERT | typeof MatchAction.OTHERS }
    | { kind: typeof MatchAction.INPUT | typeof MatchAction.SOURCE; item: AssessmentItem }
    | null;
  /** 지역을 뺀 항목. 부적합 → 확인 필요 → 소득·총자산 → 나머지 */
  items: AssessmentItem[];
  region: AssessmentItem | null;
};

type Conclusion = Omit<MatchSummary, 'items' | 'region'>;

const moneyKeys: readonly AssessmentKey[] = [
  AssessmentKey.INCOME,
  AssessmentKey.TOTAL_ASSETS,
  AssessmentKey.CAR,
];
const leadingKeys: readonly AssessmentKey[] = [AssessmentKey.INCOME, AssessmentKey.TOTAL_ASSETS];

function rank({ key, status }: AssessmentItem) {
  if (status === AssessmentStatus.INELIGIBLE) return 0;
  if (status === AssessmentStatus.UNKNOWN) return 1;
  return leadingKeys.includes(key) ? 2 : 3;
}

type SummaryOptions = {
  upcoming: boolean;
  /** 우리가 묻지 않아 직접 확인할 조건이 있는지. 항목 수에는 넣지 않는다. */
  hasSelfChecks: boolean;
  /** 내 소득으로 정한 금액 구간의 이름. 정하지 못했으면 비운다. */
  priceTierLabel?: string | null;
};

/** 지역을 뺀 항목으로 결론 하나와 버튼 하나를 정한다. */
export function matchSummary(assessment: HousingAssessment, options: SummaryOptions): MatchSummary {
  const region = assessment.items.find(({ key }) => key === AssessmentKey.REGION) ?? null;
  const items = assessment.items
    .filter(({ key }) => key !== AssessmentKey.REGION)
    .sort((a, b) => rank(a) - rank(b));
  const conclusion = conclude(items, options);
  return {
    ...conclusion,
    description: withPriceTier(conclusion, options.priceTierLabel ?? null),
    items,
    region,
  };
}

/** 금액 구간은 자격과 다르다. 맞지 않는 까닭으로 읽히지 않게 그때는 뺀다. */
export function withPriceTier(
  { tone, description }: Pick<Conclusion, 'tone' | 'description'>,
  label: string | null,
) {
  if (label === null || tone === MatchTone.BLOCKED) return description;
  const name = label.includes('소득') ? label : `소득 ${label}`;
  return `${description} 금액은 ${name} 기준이에요.`;
}

function conclude(
  items: AssessmentItem[],
  { upcoming, hasSelfChecks }: SummaryOptions,
): Conclusion {
  if (!items.length) {
    const title = hasSelfChecks ? '직접 확인할 조건이 있어요' : '따로 확인할 요건이 없어요';
    return {
      tone: MatchTone.GOOD,
      title,
      description: '소득·자산 요건이 없는 공고예요.',
      headline: title,
      action: null,
    };
  }

  const rejected = items.filter(({ status }) => status === AssessmentStatus.INELIGIBLE);
  if (rejected.length) return blocked(rejected);

  const total = items.length;
  const unknowns = items.filter(({ status }) => status === AssessmentStatus.UNKNOWN);
  if (!unknowns.length)
    return {
      tone: MatchTone.GOOD,
      title: '신청할 수 있어 보여요',
      description: hasSelfChecks
        ? `${total}개 조건이 맞아요. 직접 확인할 조건이 남아 있어요.`
        : `${total}개 조건이 모두 맞아요.`,
      headline: hasSelfChecks
        ? `${total}개 맞아요 · 직접 확인할 조건이 있어요`
        : `내 조건 ${total}개 모두 맞아요`,
      action: upcoming ? { kind: MatchAction.ALERT } : null,
    };

  const met = total - unknowns.length;
  // 거주지는 우선 조건일 수 있어 확인 필요여도 결론을 막지 않는다.
  const blocksConclusion = unknowns.some(({ key }) => key !== AssessmentKey.RESIDENCE);
  // 신청할 수 있어 보인다고 말할 때는 직접 확인할 조건이 남았다는 것도 함께 알린다.
  const remindsSelfChecks = hasSelfChecks && !blocksConclusion;
  const counted = `${total}개 중 ${met}개`;
  // 직접 확인할 조건이 더 있으면 하나만 확인하면 된다고 말하지 않는다.
  const only =
    unknowns.length === 1 && !hasSelfChecks ? ` ${unknowns[0].label}만 확인하면 돼요.` : '';
  const askable = unknowns.find(({ missing }) => missing);
  return {
    tone: blocksConclusion ? MatchTone.CHECK : MatchTone.GOOD,
    title: blocksConclusion ? `확인할 조건이 ${unknowns.length}개 있어요` : '신청할 수 있어 보여요',
    description: `${counted}가 맞아요.${remindsSelfChecks ? ' 직접 확인할 조건이 남아 있어요.' : only}`,
    headline: remindsSelfChecks
      ? `${counted} 맞아요 · 직접 확인할 조건이 있어요`
      : `내 조건 ${counted} 맞아요`,
    action: askable
      ? { kind: MatchAction.INPUT, item: askable }
      : { kind: MatchAction.SOURCE, item: unknowns[0] },
  };
}

function blocked(rejected: AssessmentItem[]): Conclusion {
  const common = {
    tone: MatchTone.BLOCKED,
    headline: BLOCKED_HEADLINE,
    action: { kind: MatchAction.OTHERS },
  };
  if (rejected.length > 1)
    return {
      ...common,
      title: `맞지 않는 조건이 ${rejected.length}개 있어요`,
      description: rejected.map(({ label }) => label).join(' · '),
    };

  const [{ key, label, reason, comparison }] = rejected;
  // 총자산과 자동차를 함께 만족하는 구간이 없을 때처럼 비교 숫자가 없으면 이유를 그대로 쓴다.
  if (!comparison || !moneyKeys.includes(key))
    return { ...common, title: `${label} 조건이 맞지 않아요`, description: reason };
  const monthly = key === AssessmentKey.INCOME ? '월 ' : '';
  return {
    ...common,
    title: `${label} 기준을 넘어요`,
    description: `기준보다 ${monthly}${formatManwon(comparison.value - comparison.limit)} 많아요.`,
  };
}

/** 내 값과 기준의 차이 */
export function gapText({ value, limit }: { value: number; limit: number }) {
  if (value === limit) return '기준과 같아요';
  return `${formatManwon(Math.abs(limit - value))} ${value < limit ? '여유' : '초과'}`;
}

/** 기준을 따로 보여주는 줄에서는 이유 끝의 괄호에 든 같은 기준을 뺀다. */
export function reasonText({ reason, requirement }: AssessmentItem) {
  return requirement ? reason.replace(/ \([^()]*\)$/, '') : reason;
}

export function regionText({ status, reason }: AssessmentItem) {
  if (status === AssessmentStatus.ELIGIBLE) return '희망 지역에 있는 집이에요.';
  if (status === AssessmentStatus.INELIGIBLE) return '희망 지역이 아니에요.';
  return reason;
}
