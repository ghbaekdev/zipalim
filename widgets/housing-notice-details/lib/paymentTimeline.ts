import type { HousingBrief, PaymentPlan } from '@/entities/housing-notices/model/housingDetail';

import {
  formatKrw,
  formatManwon,
} from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import {
  BriefPointLabel,
  PaymentWhen,
} from '../../../entities/housing-notices/model/housingDetail.ts';

type PaymentStep = PaymentPlan['steps'][number];

export type PaymentRow = {
  when: PaymentWhen;
  title: string;
  /** 이 시점에 내는 돈의 합. 모르는 금액이 하나라도 있으면 null */
  total: string | null;
  lines: { label: string; amount: string; note: string | null }[];
};

export type ShareStep = {
  label: string;
  /** 이번에 내는 몫. 하나라도 읽지 못했거나 합이 100을 넘으면 모두 null */
  percent: number | null;
  amount: string;
  note: string | null;
};

/** 화면에 나오는 순서. 나중에 내는 돈은 shareSchedule이 따로 보여준다. */
const TIMES = [
  { when: PaymentWhen.CONTRACT, title: '계약할 때' },
  { when: PaymentWhen.CONSTRUCTION, title: '공사 중' },
  { when: PaymentWhen.MOVE_IN, title: '입주할 때' },
  { when: PaymentWhen.MONTHLY, title: '매달' },
];

/** 언제 얼마를 내는지. 분양이라 매달 내는 돈이 없으면 없다고 적는다. */
export function paymentTimeline({ steps }: PaymentPlan): PaymentRow[] {
  return TIMES.flatMap(({ when, title }): PaymentRow[] => {
    const mine = steps.filter((step) => step.when === when);
    if (mine.length) return [{ when, title, total: totalText(mine), lines: mine.map(toLine) }];
    return when === PaymentWhen.MONTHLY ? [{ when, title, total: '없음', lines: [] }] : [];
  });
}

/** 입주한 뒤 나눠 내는 돈과 비율 */
export function shareSchedule({ steps }: PaymentPlan): ShareStep[] {
  const later = steps.filter(({ when }) => when === PaymentWhen.LATER);
  const percents = later.map(({ label }) => labelPercent(label));
  const readable =
    percents.every((percent) => percent !== null) &&
    percents.reduce((sum, percent) => sum + percent, 0) <= 100;
  return later.map((step, index) => ({
    ...toLine(step),
    percent: readable ? percents[index] : null,
  }));
}

/** 사전청약 당첨자만 쓰는 방식을 뒤로 보내, 처음에는 다른 방식이 보이게 한다. */
export function orderPaymentPlans(plans: PaymentPlan[]) {
  return plans.toSorted(
    (a, b) => Number(isForEarlyWinners(a.name)) - Number(isForEarlyWinners(b.name)),
  );
}

/** "언제 팔 수 있나요?"에 쓰는 요점 */
export function resalePoints<T extends Pick<HousingBrief['points'][number], 'label' | 'text'>>(
  points: T[],
) {
  return points.filter(
    ({ label, text }) => label === BriefPointLabel.LIVING && /거주\s*의무|전매/.test(text),
  );
}

/** '사전청약 당첨자 외 당첨자'처럼 사전청약 당첨자를 뺀 이름은 아니다. */
function isForEarlyWinners(name: string) {
  return /사전\s*청약/.test(name) && !/사전\s*청약.*(\s외|이외|제외|아닌)/.test(name);
}

function toLine(step: PaymentStep) {
  const { label, note } = step;
  return { label, amount: amountText(step), note };
}

function amountText({ when, amountKrw, times, note }: PaymentStep) {
  if (amountKrw === null) {
    return note && /계약(할 때|\s*시)[^.]*안내/.test(note)
      ? '금액은 계약할 때 안내'
      : '금액 확인 필요';
  }
  const repeated = when !== PaymentWhen.MONTHLY && times !== null && times > 1;
  return `${money(amountKrw, when)}${repeated ? `씩 ${times}번` : ''}${interestText([note])}`;
}

function totalText(steps: PaymentStep[]) {
  let sum = 0;
  for (const { when, amountKrw, times } of steps) {
    // 매달 내는 돈은 한 달치를 적는다. 다른 돈은 몇 번 내는지 모르면 더하지 않는다.
    const count = when === PaymentWhen.MONTHLY ? 1 : times;
    if (amountKrw === null || count === null) return null;
    sum += amountKrw * count;
  }
  return `${money(sum, steps[0].when)}${interestText(steps.map(({ note }) => note))}`;
}

/** 매달 내는 돈은 만원 아래도 적는다. */
function money(value: number, when: PaymentWhen) {
  return when === PaymentWhen.MONTHLY ? formatKrw(value) : formatManwon(value);
}

function interestText(notes: (string | null)[]) {
  const hasInterest = notes.some(
    (note) => note && /(?<!무|연체\s?)이자/.test(note) && !/이자[는가도]?\s*없/.test(note),
  );
  return hasInterest ? ' + 이자' : '';
}

/** 이름에 비율이 하나만 적혀 있을 때만 읽는다. */
function labelPercent(label: string) {
  const found = [...label.matchAll(/(\d+(?:\.\d+)?)\s*%/g)];
  return found.length === 1 ? Number(found[0][1]) : null;
}
