import assert from 'node:assert/strict';
import { test } from 'node:test';

import {
  orderPaymentPlans,
  paymentTimeline,
  resalePoints,
  shareSchedule,
} from './paymentTimeline.ts';

const step = (when, label, amountKrw, times = 1, note = null) => ({
  when,
  label,
  amountKrw,
  times,
  note,
});
const plan = (...steps) => ({ name: '일반 분양', example: '59A 1층', steps });
const totals = (value) => paymentTimeline(value).map(({ title, total }) => [title, total]);
const row = (value, title) =>
  paymentTimeline(value).find((item) => item.title === title) ?? { lines: [] };
const won = (text) => {
  const [, eok = '0', man = '0'] = text.match(/^(?:(\d+)억 ?)?(?:([\d,]+)만)?원$/);
  return Number(eok) * 100_000_000 + Number(man.replace(',', '')) * 10_000;
};

// sale-1539
const suwon = plan(
  step('contract', '계약금', 46_762_000),
  step('construction', '중도금', 46_762_000, 6),
  step('moveIn', '잔금', 79_786_000),
  step('moveIn', '융자금(주택도시기금)', 60_500_000),
);
// sale-1534
const siheung = [
  {
    ...plan(
      step('contract', '계약금 5%', 18_661_000),
      step('construction', '중도금 30%', 111_969_000),
      step('moveIn', '잔금', 187_600_000),
      step('moveIn', '융자금(주택도시기금)', 55_000_000),
    ),
    name: '사전청약 당첨자',
  },
  {
    ...plan(
      step('contract', '계약금 10%', 37_323_000),
      step('construction', '중도금 각 15%', 55_984_000, 4),
      step('moveIn', '잔금', 56_971_000),
      step('moveIn', '융자금(주택도시기금)', 55_000_000),
    ),
    name: '사전청약 당첨자 외 당첨자',
  },
];
// gh-65302 같은 지분적립형
const shares = plan(
  step('later', '2회차 지분 20%', 126_900_000, 1, '2035년 1월 예정, 가산이자가 붙어요'),
  step('moveIn', '잔금', 102_890_000),
  step('moveIn', '임대보증금', 330_000_000),
  step('construction', '중도금', 94_890_000, 6),
);

test('시점 순서로 묶고 같은 시점의 금액을 더한다', () => {
  assert.deepEqual(totals(suwon), [
    ['계약할 때', '4,676만원'],
    ['공사 중', '2억 8,057만원'],
    ['입주할 때', '1억 4,028만원'],
    ['매달', '없음'],
  ]);
  assert.deepEqual(row(suwon, '공사 중').lines, [
    { label: '중도금', amount: '4,676만원씩 6번', note: null },
  ]);
});

test('시점별 합계를 모두 더하면 예시 주택의 분양가다', () => {
  for (const [value, price] of [
    [suwon, 467_620_000],
    [siheung[0], 373_230_000],
    [siheung[1], 373_230_000],
  ]) {
    const paid = totals(value).filter(([title]) => title !== '매달');
    const sum = paid.reduce((all, [, total]) => all + won(total), 0);
    assert.ok(Math.abs(sum - price) <= 10_000, `${sum} ≠ ${price}`);
  }
});

test('지분적립형: 임대보증금은 입주할 때 더하고 나중에 내는 지분은 뺀다', () => {
  assert.deepEqual(row(shares, '입주할 때'), {
    when: 'moveIn',
    title: '입주할 때',
    total: '4억 3,289만원',
    lines: [
      { label: '잔금', amount: '1억 289만원', note: null },
      { label: '임대보증금', amount: '3억 3,000만원', note: null },
    ],
  });
  assert.equal(row(shares, '공사 중').total, '5억 6,934만원');
  assert.equal(row(shares, '공사 중').lines[0].amount, '9,489만원씩 6번');
  assert.deepEqual(
    paymentTimeline(shares).map(({ when }) => when),
    ['construction', 'moveIn', 'monthly'],
  );
});

test('토지임대부: 매달 내는 돈은 천원까지 적고 없는 시점은 뺀다', () => {
  const land = plan(
    step('contract', '계약금', 30_000_000),
    step('monthly', '토지임대료', 426_000, null),
  );
  assert.deepEqual(totals(land), [
    ['계약할 때', '3,000만원'],
    ['매달', '42만 6,000원'],
  ]);
});

test('금액이나 횟수를 하나라도 모르면 그 시점의 합계를 적지 않는다', () => {
  const unknown = (note) =>
    row(
      plan(step('moveIn', '잔금', 112_950_000), step('moveIn', '관리비 예치금', null, 1, note)),
      '입주할 때',
    );
  const told = unknown('잔금을 낼 때 함께 내며 금액은 계약할 때 세대별로 안내해요');
  assert.equal(told.total, null);
  assert.deepEqual(
    told.lines.map(({ amount }) => amount),
    ['1억 1,295만원', '금액은 계약할 때 안내'],
  );
  const amount = (note) => unknown(note).lines[1].amount;
  assert.equal(amount('금액은 계약 시 세대별로 따로 안내해요.'), '금액은 계약할 때 안내');
  // sale-1434: 언제 안내하는지 적혀 있지 않다.
  assert.equal(amount('잔금 납부 시 함께 납부하고 세대별로 별도 안내해요.'), '금액 확인 필요');
  assert.equal(amount(null), '금액 확인 필요');
  assert.equal(row(plan(step('construction', '중도금', 50_000_000, null)), '공사 중').total, null);
});

test('이자가 붙는 금액과 그 합계에 이자를 표시한다', () => {
  const total = (note) =>
    row(
      plan(step('moveIn', '잔금', 100_000_000), step('moveIn', '융자금', 50_000_000, 1, note)),
      '입주할 때',
    ).total;
  assert.equal(total('이자가 붙어요'), '1억 5,000만원 + 이자');
  assert.equal(total('무이자로 나눠 내요'), '1억 5,000만원');
  assert.equal(total('이자는 없어요'), '1억 5,000만원');
  assert.equal(total('기한을 넘기면 연체이자를 내요'), '1억 5,000만원');
});

test('나중에 사는 지분의 비율을 이름에서 읽는다', () => {
  assert.deepEqual(shareSchedule(shares), [
    {
      label: '2회차 지분 20%',
      percent: 20,
      amount: '1억 2,690만원 + 이자',
      note: '2035년 1월 예정, 가산이자가 붙어요',
    },
  ]);
  assert.deepEqual(shareSchedule(suwon), []);
});

test('비율을 하나라도 읽지 못하거나 합이 100을 넘으면 비율을 모두 비운다', () => {
  const percents = (...labels) =>
    shareSchedule(plan(...labels.map((label) => step('later', label, 1_000_000)))).map(
      ({ percent }) => percent,
    );
  assert.deepEqual(percents('2회차 12.5%', '3회차 20%'), [12.5, 20]);
  assert.deepEqual(percents('2회차 20%', '3회차'), [null, null]);
  assert.deepEqual(percents('2회차 20%(누적 40%)'), [null]);
  assert.deepEqual(percents('2회차 60%', '3회차 60%'), [null, null]);
});

test('사전청약 당첨자의 방식만 뒤로 보낸다', () => {
  const names = (...values) =>
    orderPaymentPlans(values.map((name) => ({ name }))).map(({ name }) => name);
  assert.deepEqual(
    orderPaymentPlans(siheung).map(({ name }) => name),
    ['사전청약 당첨자 외 당첨자', '사전청약 당첨자'],
  );
  assert.deepEqual(names('사전청약', '일반 분양', '토지임대부'), [
    '일반 분양',
    '토지임대부',
    '사전청약',
  ]);
  assert.deepEqual(names('사전청약 당첨자', '본청약(사전청약 당첨자 제외)'), [
    '본청약(사전청약 당첨자 제외)',
    '사전청약 당첨자',
  ]);
});

test('거주 요점 가운데 거주의무나 전매를 말하는 문장만 고른다', () => {
  assert.deepEqual(
    resalePoints([
      { label: '거주', text: '입주는 2029년 7월 예정이고 전매 제한 3년이 있어요.' },
      { label: '거주', text: '거주 의무 5년이 있어요.' },
      { label: '거주', text: '잔금을 내면 바로 입주할 수 있어요.' },
      { label: '주의', text: '전매하면 계약이 취소돼요.' },
    ]).map(({ text }) => text),
    ['입주는 2029년 7월 예정이고 전매 제한 3년이 있어요.', '거주 의무 5년이 있어요.'],
  );
});
