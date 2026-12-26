import assert from 'node:assert/strict';
import { test } from 'node:test';

import { gapText, matchSummary, reasonText, regionText } from './matchSummary.ts';

const labels = {
  region: '지역',
  homeless: '무주택',
  income: '소득',
  totalAssets: '총자산',
  car: '자동차',
  age: '나이',
  marriage: '혼인',
  residence: '거주지',
  target: '대상',
  subscription: '청약통장',
};
const item = (key, status, extra = {}) => ({
  key,
  label: labels[key],
  status,
  reason: `${labels[key]} 이유`,
  ...extra,
});
const ok = (key, extra) => item(key, '적합', extra);
const unknown = (key, extra) => item(key, '확인 필요', extra);
const no = (key, extra) => item(key, '부적합', extra);
const summarize = (items, upcoming = false, hasSelfChecks = false) =>
  matchSummary({ status: '확인 필요', items }, { upcoming, hasSelfChecks });

const eight = [
  'homeless',
  'income',
  'totalAssets',
  'car',
  'age',
  'marriage',
  'target',
  'subscription',
];
const eightWith = (count) => eight.map((key, i) => (i < count ? unknown(key) : ok(key)));

test('모두 적합', () => {
  const items = [ok('homeless'), ok('income'), ok('age')];
  const summary = summarize(items);
  assert.equal(summary.tone, 'good');
  assert.equal(summary.title, '신청할 수 있어 보여요');
  assert.equal(summary.description, '3개 조건이 모두 맞아요.');
  assert.equal(summary.headline, '내 조건 3개 모두 맞아요');
  assert.equal(summary.action, null);
  assert.deepEqual(summarize(items, true).action, { kind: 'alert' });
});

test('거주지만 확인 필요면 신청할 수 있어 보인다', () => {
  const residence = unknown('residence', { missing: 'applicant_residence_district' });
  const summary = summarize([ok('homeless'), ok('income'), residence], true);
  assert.equal(summary.tone, 'good');
  assert.equal(summary.title, '신청할 수 있어 보여요');
  assert.equal(summary.description, '3개 중 2개가 맞아요. 거주지만 확인하면 돼요.');
  assert.equal(summary.headline, '내 조건 3개 중 2개 맞아요');
  assert.deepEqual(summary.action, { kind: 'input', item: residence });
});

test('거주지가 아닌 항목은 하나만 확인 필요여도 확인할 조건으로 말한다', () => {
  for (const key of eight) {
    const items = eight.map((other) => (other === key ? unknown(key) : ok(other)));
    const summary = summarize(items, true);
    assert.equal(summary.tone, 'check', key);
    assert.equal(summary.title, '확인할 조건이 1개 있어요');
    assert.equal(summary.description, `8개 중 7개가 맞아요. ${labels[key]}만 확인하면 돼요.`);
    assert.equal(summary.headline, '내 조건 8개 중 7개 맞아요');
    assert.deepEqual(summary.action, { kind: 'source', item: unknown(key) });
  }
});

test('거주지와 소득이 확인 필요면 둘 다 센다', () => {
  const summary = summarize([ok('homeless'), unknown('residence'), unknown('income'), ok('age')]);
  assert.equal(summary.tone, 'check');
  assert.equal(summary.title, '확인할 조건이 2개 있어요');
  assert.equal(summary.description, '4개 중 2개가 맞아요.');
});

test('input은 missing이 있는 첫 항목이다', () => {
  const car = unknown('car', { missing: 'hasVehicle' });
  const summary = summarize([unknown('age'), car, ok('homeless'), ok('income')]);
  assert.deepEqual(summary.action, { kind: 'input', item: car });
});

test('확인 필요가 여럿', () => {
  const summary = summarize([unknown('age'), unknown('car'), ok('homeless')]);
  assert.equal(summary.tone, 'check');
  assert.equal(summary.title, '확인할 조건이 2개 있어요');
  assert.equal(summary.description, '3개 중 1개가 맞아요.');
  assert.equal(summary.headline, '내 조건 3개 중 1개 맞아요');
  assert.deepEqual(summary.action, { kind: 'source', item: unknown('age') });

  assert.equal(summarize(eightWith(4)).title, '확인할 조건이 4개 있어요');
});

test('소득·총자산·자동차 하나가 기준을 넘으면 넘은 금액을 알려준다', () => {
  const over = { comparison: { value: 8_485_300, limit: 7_000_000 } };
  const income = summarize([ok('homeless'), no('income', over), unknown('age')], true);
  assert.equal(income.tone, 'blocked');
  assert.equal(income.title, '소득 기준을 넘어요');
  assert.equal(income.description, '기준보다 월 148만원 많아요.');
  assert.equal(income.headline, '내 조건과 맞지 않는 항목이 있어요');
  assert.deepEqual(income.action, { kind: 'others' });

  for (const key of ['totalAssets', 'car']) {
    const summary = summarize([no(key, over)]);
    assert.equal(summary.title, `${labels[key]} 기준을 넘어요`);
    assert.equal(summary.description, '기준보다 148만원 많아요.');
  }
  const slight = summarize([no('car', { comparison: { value: 7_003_000, limit: 7_000_000 } })]);
  assert.equal(slight.description, '기준보다 1만원 미만 많아요.');
});

test('비교 숫자가 없거나 다른 항목이면 조건이 맞지 않는다고 말한다', () => {
  for (const key of ['totalAssets', 'age']) {
    const summary = summarize([no(key), ok('homeless')]);
    assert.equal(summary.title, `${labels[key]} 조건이 맞지 않아요`);
    assert.equal(summary.description, `${labels[key]} 이유`);
    assert.deepEqual(summary.action, { kind: 'others' });
  }
});

test('부적합 둘 이상', () => {
  const summary = summarize([no('homeless'), ok('income'), no('age'), unknown('car')]);
  assert.equal(summary.tone, 'blocked');
  assert.equal(summary.title, '맞지 않는 조건이 2개 있어요');
  assert.equal(summary.description, '무주택 · 나이');
  assert.equal(summary.headline, '내 조건과 맞지 않는 항목이 있어요');
  assert.deepEqual(summary.action, { kind: 'others' });
});

test('확인 필요가 더 많아도 부적합이 결론이다', () => {
  const summary = summarize([unknown('income'), unknown('age'), unknown('car'), no('homeless')]);
  assert.equal(summary.tone, 'blocked');
  assert.equal(summary.title, '무주택 조건이 맞지 않아요');
});

test('비교할 항목 없음', () => {
  const region = ok('region');
  const summary = summarize([region], true);
  assert.equal(summary.tone, 'good');
  assert.equal(summary.title, '따로 확인할 요건이 없어요');
  assert.equal(summary.description, '소득·자산 요건이 없는 공고예요.');
  assert.equal(summary.headline, '따로 확인할 요건이 없어요');
  assert.equal(summary.action, null);
  assert.deepEqual(summary.items, []);
  assert.equal(summary.region, region);
});

test('직접 확인할 조건이 있으면 세지 않고 설명과 한 줄에서 알린다', () => {
  const items = [ok('income'), ok('homeless'), ok('age')];
  const summary = summarize(items, true, true);
  assert.equal(summary.tone, 'good');
  assert.equal(summary.title, '신청할 수 있어 보여요');
  assert.equal(summary.description, '3개 조건이 맞아요. 직접 확인할 조건이 남아 있어요.');
  assert.equal(summary.headline, '3개 맞아요 · 직접 확인할 조건이 있어요');
  assert.deepEqual(summary.items, items);
  assert.deepEqual(summary.action, { kind: 'alert' });
});

test('직접 확인할 조건이 있으면 한 항목만 확인하면 된다고 말하지 않는다', () => {
  const summary = summarize([ok('homeless'), unknown('income')], false, true);
  assert.equal(summary.title, '확인할 조건이 1개 있어요');
  assert.equal(summary.description, '2개 중 1개가 맞아요.');
  assert.equal(summary.headline, '내 조건 2개 중 1개 맞아요');
});

test('거주지만 확인 필요면 직접 확인할 조건이 남았다고 함께 알린다', () => {
  const summary = summarize([ok('homeless'), ok('income'), unknown('residence')], true, true);
  assert.equal(summary.tone, 'good');
  assert.equal(summary.title, '신청할 수 있어 보여요');
  assert.equal(summary.description, '3개 중 2개가 맞아요. 직접 확인할 조건이 남아 있어요.');
  assert.equal(summary.headline, '3개 중 2개 맞아요 · 직접 확인할 조건이 있어요');
});

test('비교할 항목이 없어도 직접 확인할 조건이 있으면 요건이 없다고 말하지 않는다', () => {
  const summary = summarize([], false, true);
  assert.equal(summary.title, '직접 확인할 조건이 있어요');
  assert.equal(summary.headline, '직접 확인할 조건이 있어요');
  assert.equal(summary.description, '소득·자산 요건이 없는 공고예요.');
});

test('부적합이면 직접 확인할 조건이 결론을 바꾸지 않는다', () => {
  const items = [no('homeless'), ok('income')];
  assert.deepEqual(summarize(items, false, true), summarize(items));
});

test('지역은 세지 않고 따로 돌려준다', () => {
  for (const region of [no('region'), unknown('region', { missing: 'desired_regions' })]) {
    const summary = summarize([region, ok('homeless')]);
    assert.equal(summary.tone, 'good');
    assert.equal(summary.description, '1개 조건이 모두 맞아요.');
    assert.equal(summary.action, null);
    assert.deepEqual(summary.items, [ok('homeless')]);
    assert.equal(summary.region, region);
  }
  assert.equal(summarize([ok('homeless')]).region, null);
});

test('부적합, 확인 필요, 소득·총자산, 나머지 순이고 같은 묶음은 받은 순서다', () => {
  const summary = summarize([
    ok('homeless'),
    ok('income'),
    ok('totalAssets'),
    ok('car'),
    unknown('age'),
    no('marriage'),
    unknown('residence'),
    no('target'),
  ]);
  assert.deepEqual(
    summary.items.map(({ key }) => key),
    ['marriage', 'target', 'age', 'residence', 'income', 'totalAssets', 'homeless', 'car'],
  );
});

test('기준과의 차이', () => {
  assert.equal(gapText({ value: 5_580_000, limit: 7_000_000 }), '142만원 여유');
  assert.equal(gapText({ value: 8_485_300, limit: 7_000_000 }), '148만원 초과');
  assert.equal(gapText({ value: 7_003_000, limit: 7_000_000 }), '1만원 미만 초과');
  assert.equal(gapText({ value: 7_000_000, limit: 7_000_000 }), '기준과 같아요');
});

test('지역 한 줄', () => {
  assert.equal(regionText(ok('region')), '희망 지역에 있는 집이에요.');
  assert.equal(regionText(no('region')), '희망 지역이 아니에요.');
  assert.equal(regionText(unknown('region')), '지역 이유');
});

test('기준을 따로 보여주면 이유 끝의 같은 기준은 뺀다', () => {
  const reason = '자동차가액을 저장하지 않았어요 (최대 5,451만원)';
  assert.equal(
    reasonText(unknown('car', { reason, requirement: '최대 5,451만원' })),
    '자동차가액을 저장하지 않았어요',
  );
  assert.equal(reasonText(unknown('car', { reason })), reason);
  assert.equal(reasonText(unknown('age', { requirement: '만 19세 이상' })), '나이 이유');
});

test('내 소득의 금액 구간은 설명에만 더하고, 맞지 않는 공고에서는 뺀다', () => {
  const describe = (items, priceTierLabel) =>
    matchSummary(
      { status: '확인 필요', items },
      { upcoming: false, hasSelfChecks: false, priceTierLabel },
    );
  const items = [ok('homeless'), ok('income')];
  const summary = describe(items, '소득 80% 초과');
  assert.equal(summary.tone, 'good');
  assert.equal(summary.description, '2개 조건이 모두 맞아요. 금액은 소득 80% 초과 기준이에요.');
  assert.equal(summary.headline, '내 조건 2개 모두 맞아요');
  assert.match(describe(items, '80% 초과').description, / 금액은 소득 80% 초과 기준이에요\.$/);
  assert.equal(describe([no('totalAssets')], '소득 80% 초과').description, '총자산 이유');
});
