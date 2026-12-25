import type { HousingBrief, PaymentPlan } from '@/entities/housing-notices/model/housingDetail';

import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import {
  BriefPointLabel,
  PaymentWhen,
} from '../../../entities/housing-notices/model/housingDetail.ts';

type PaymentStep = PaymentPlan['steps'][number];

export type PaymentRow = {
  when: PaymentWhen;
  title: string;
  /** 이 시점에 내는 돈의 합. 금액이나 횟수를 하나라도 모르면 null */
  total: string | null;
  lines: { label: string; amount: string; note: string | null }[];
};

export type ShareStep = {
  label: string;
  /** 막대로 그릴 한 번의 몫. 0이면 null, 하나라도 읽지 못했거나 합이 100을 넘으면 모두 null */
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

/** 언제 얼마를 내는지. 공고에 적히지 않은 시점은 뺀다. */
export function paymentTimeline({ steps }: PaymentPlan): PaymentRow[] {
  return TIMES.flatMap(({ when, title }) => {
    const mine = steps.filter((step) => step.when === when);
    return mine.length ? [{ when, title, total: totalText(mine), lines: mine.map(toLine) }] : [];
  });
}

/** 분양가에 들지 않는 돈 */
const outsidePrice = /관리비|예치금|보증금|임대료|발코니|취득세|인지세/;
/** '잔금(관리비 예치금 별도)'처럼 그 금액에 들지 않는다고 적은 부분 */
const leftOut =
  /\([^)]*(별도|따로|제외|[미불]포함)[^)]*\)|,[^,()]*(별도|따로|제외|[미불]포함)[^,()]*$/g;

/** 합계를 그 시점에 드는 돈 전부로 읽지 않게 하는 안내 */
export function separateCostText({ steps }: PaymentPlan) {
  const labels = steps.map(({ label }) => label.replace(leftOut, ''));
  const lists = (cost: RegExp) => labels.some((label) => cost.test(label));
  const costs = [
    ...(lists(/발코니/) ? [] : ['발코니 확장비']),
    '세금',
    ...(lists(/관리비|예치금/) ? [] : ['관리비 예치금']),
  ];
  const what = lists(outsidePrice) ? '계약부터 입주까지 내는' : '분양가를 나눠 내는';
  return `${what} 금액이에요. ${costs.join(', ')}은 따로 낼 수 있어요.`;
}

/** 입주한 뒤 나눠 내는 돈과 비율 */
export function shareSchedule({ steps }: PaymentPlan): ShareStep[] {
  const later = steps.filter(({ when }) => when === PaymentWhen.LATER);
  const percents = later.map(({ label }) => labelPercent(label));
  // 하나라도 모르면 합이 NaN이 되어 막대를 그리지 않는다.
  const sum = later.reduce(
    (all, step, index) => all + (percents[index] ?? NaN) * (payCount(step) ?? NaN),
    0,
  );
  return later.map((step, index) => ({
    ...toLine(step),
    percent: sum <= 100 ? percents[index] || null : null,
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
  return (
    /사전\s*청약/.test(name) && !/사전\s*청약.*(외(?!국인)|아닌|미당첨|비당첨|없음|없는)/.test(name)
  );
}

function toLine(step: PaymentStep) {
  const { label, note } = step;
  return { label, amount: amountText(step), note };
}

function amountText(step: PaymentStep) {
  const { amountKrw, note } = step;
  if (amountKrw === null) {
    return note && /계약(할 때|\s*시)[^.]*안내/.test(note)
      ? '금액은 계약할 때 안내'
      : '금액 확인 필요';
  }
  const amount = formatKrw(amountKrw);
  const count = payCount(step);
  const interest = addsInterest(note) ? INTEREST : '';
  if (count === null) return `한 번에 ${amount}${interest} · 횟수 확인 필요`;
  return `${amount}${count > 1 ? `씩 ${count}번` : ''}${interest}`;
}

function totalText(steps: PaymentStep[]) {
  let sum = 0;
  for (const step of steps) {
    const count = payCount(step);
    if (step.amountKrw === null || count === null) return null;
    sum += step.amountKrw * count;
  }
  return `${formatKrw(sum)}${steps.some(({ note }) => addsInterest(note)) ? INTEREST : ''}`;
}

/** 내는 횟수. 매달 내는 돈은 한 달치만 세고, 모르면 null */
function payCount({ when, times }: PaymentStep) {
  return when === PaymentWhen.MONTHLY ? 1 : times || null;
}

const INTEREST = ' + 이자';
/** '이자가 붙어요', '이자를 함께 내요' */
const addedInterest = /이자.*(붙|더해|가산|추가|(더|함께|같이|따로)\s*내)/;
/** 붙지 않거나, 늦을 때만 붙거나, 이미 든 이자 */
const otherInterest =
  /무이자|없|않|안\s|아니|면제|제외|포함|연체|늦|지연|넘기|넘으|지나|밀리|[은진한] 금액/;
/** 사는 사람이 아닌 쪽이 내는 이자 */
const otherPayer =
  /(시행|시공|건설|사업|공사|LH|SH|GH|정부|지자체|국가|회사|은행|기금)\S*(이|가|에서)\s|대신|지원|대납/;

/** 사는 사람이 이자를 더 낸다고 분명히 적힌 절이 있는지. 애매하면 아니라고 본다. 메모는 늘 그대로 보인다. */
function addsInterest(note: string | null) {
  if (!note) return false;
  return (
    note
      // '기한을 넘기면, 이자가 …'의 조건은 뒤와 한 절이다.
      .replace(/(면|때|시|경우)(에는|에|는)?,/g, '$1$2 ')
      .split(/[.,;·\n]/)
      .some((sentence) => {
        if (otherPayer.test(sentence)) return false;
        return sentence
          .split(/(?<=[고며])\s/)
          .some((clause) => addedInterest.test(clause) && !otherInterest.test(clause));
      })
  );
}

/** 이름에 비율이 하나만 적혀 있을 때만 읽는다. */
function labelPercent(label: string) {
  const found = [...label.matchAll(/(\d+(?:\.\d+)?)\s*%/g)];
  return found.length === 1 ? Number(found[0][1]) : null;
}
