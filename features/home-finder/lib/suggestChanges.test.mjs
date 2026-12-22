import assert from 'node:assert/strict';
import test from 'node:test';

import { raiseBudget, suggestChanges } from './suggestChanges.ts';

const EOK = 100_000_000;
const home = (eok, region, area = 50, type = '일반') => ({
  name: '집',
  region,
  exclusiveAreaM2: area,
  depositKrw: eok * EOK,
  monthlyRentKrw: eok * 100_000,
  supplies: [{ type, count: 1 }],
});
const area = { id: '40', label: '40~60㎡', min: 40, max: 60 };
const filters = (fields) => ({ maxKrw: null, area: null, regions: [], supplies: [], ...fields });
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
