import assert from 'node:assert/strict';
import test from 'node:test';

import { cheapestHint, raiseBudget, suggestChanges } from './suggestChanges.ts';

const EOK = 100_000_000;
const home = (eok, region, area = 50, type = '일반') => ({
  name: '집',
  region,
  exclusiveAreaM2: area,
  depositKrw: eok * EOK,
  monthlyRentKrw: eok * 100_000,
  tiers: [],
  supplies: [{ type, count: 1 }],
});
const area = { id: '40', label: '40~60㎡', min: 40, max: 60 };
const filters = (fields) => ({
  maxKrw: null,
  area: null,
  regions: [],
  supplies: [],
  moveIn: null,
  ...fields,
});
const brief = (changes) => changes.map(({ kind, label, count }) => [kind, label, count]);

test('결과가 없으면 조건 하나를 풀어 나오는 집 수를 알려준다', () => {
  const homes = [
    ...Array.from({ length: 5 }, () => home(2, '구로구')),
    home(3.5, '강서구'),
    home(4, '강서구'),
  ];
  const changes = suggestChanges(
    homes,
    filters({ maxKrw: 3 * EOK, area, regions: ['강서구'] }),
    'deposit',
  );
  assert.deepEqual(brief(changes), [
    ['region', '지역을 전체로 넓히기', 5],
    ['budget', '전세금 1억원 올리기', 2],
  ]);
  assert.deepEqual(changes[0].filters, filters({ maxKrw: 3 * EOK, area }));
  assert.equal(changes[1].filters.maxKrw, 4 * EOK);
});

test('면적과 공급 유형도 풀어 보고, 월세는 10만원을 올려 본다', () => {
  const homes = [home(3, '강서구', 50, '일반')];
  const suggest = (fields) => brief(suggestChanges(homes, filters(fields), 'rent'));
  assert.deepEqual(suggest({ area: { ...area, min: 60, max: 85 } }), [
    ['area', '면적을 전체로 넓히기', 1],
  ]);
  assert.deepEqual(suggest({ supplies: ['주거약자'] }), [
    ['supply', '공급 유형을 전체로 넓히기', 1],
  ]);
  assert.deepEqual(suggest({ maxKrw: 200_000 }), [['budget', '월세 10만원 올리기', 1]]);
});

test('결과가 있거나 하나만 바꿔서는 안 되면 제안이 없다', () => {
  const homes = [home(3, '강서구')];
  assert.deepEqual(suggestChanges(homes, filters({ regions: ['강서구'] }), 'deposit'), []);
  assert.deepEqual(
    suggestChanges(homes, filters({ maxKrw: EOK, regions: ['마포구'] }), 'deposit'),
    [],
  );
});

test('예산을 5천만원 올려 늘어나는 집 수를 센다', () => {
  const homes = [home(3, '강서구'), home(3.4, '강서구')];
  const raise = (fields) => raiseBudget(homes, filters(fields), 'deposit');
  assert.deepEqual(raise({ maxKrw: 3 * EOK }), { maxKrw: 3.5 * EOK, added: 1 });
  assert.equal(raise({}), null);
  assert.equal(raise({ maxKrw: 2.9 * EOK }), null);
  assert.equal(raise({ maxKrw: 4 * EOK }), null);
});

test('입주 시기도 풀어 본다', () => {
  const homes = [home(3, '강서구', 50, '재공급(예비) 일반')];
  assert.deepEqual(brief(suggestChanges(homes, filters({ moveIn: 'new' }), 'deposit')), [
    ['move_in', '입주 시기를 전체로 넓히기', 1],
  ]);
});

test('예산이 고른 구분의 최저 금액보다 낮으면 그 금액을 알린다', () => {
  // sh-315160의 가장 싼 집
  const homes = [
    { ...home(2, '성북구', 33, '재공급(예비) 일반'), depositKrw: 255_060_000 },
    { ...home(4, '강동구', 49, '신규공급 일반'), depositKrw: 418_080_000 },
  ];
  const hint = (fields, group = null) => cheapestHint(homes, filters(fields), 'deposit', group);
  assert.equal(
    hint({ maxKrw: 3 * EOK, moveIn: 'new' }),
    '이 공고의 신규 입주 집은 4억 1,808만원부터예요. 예산을 올려 보세요.',
  );
  assert.equal(
    hint({ maxKrw: 2 * EOK }),
    '이 공고의 집은 2억 5,506만원부터예요. 예산을 올려 보세요.',
  );
  assert.equal(
    hint({ maxKrw: 2 * EOK }, '신혼부부'),
    '이 공고의 신혼부부 집은 2억 5,506만원부터예요. 예산을 올려 보세요.',
  );
  // 예산이 아니라 지역 때문에 없으면 예산을 올리라고 하지 않는다
  assert.equal(hint({ maxKrw: 3 * EOK, regions: ['강동구'] }), null);
  assert.equal(hint({ moveIn: 'new' }), null);
});

test('최저 금액은 고른 구간의 금액으로 말한다', () => {
  const tier = (supplyType, monthlyRentKrw) => ({ supplyType, depositKrw: 1, monthlyRentKrw });
  const tiers = [tier('청년 1순위', 200_000), tier('청년 2순위', 250_000)];
  const homes = [{ ...home(2, '강서구', 27, '청년 1순위'), monthlyRentKrw: 200_000, tiers }];
  const hint = (supplies) =>
    cheapestHint(homes, filters({ maxKrw: 100_000, supplies }), 'rent', null);
  assert.equal(
    hint(['청년 2순위']),
    '이 공고의 청년 2순위 집은 월 25만원부터예요. 예산을 올려 보세요.',
  );
  assert.equal(
    hint(['청년 1순위']),
    '이 공고의 청년 1순위 집은 월 20만원부터예요. 예산을 올려 보세요.',
  );
});
