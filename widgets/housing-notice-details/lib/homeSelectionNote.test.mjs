import assert from 'node:assert/strict';
import test from 'node:test';

import { homeSelectionNote, homeSelectionOf, recruitRegions } from './homeSelectionNote.ts';

const NO_HOMES = { title: null, text: '공고문에 집 목록이 없어요' };
const unit = (fields = {}) => ({
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...fields,
});
const note = (...units) => homeSelectionNote({ locations: [{ units }] });

test('집이 하나도 없으면 집 목록이 없다고 알린다', () => {
  assert.deepEqual(homeSelectionNote({ locations: [] }), NO_HOMES);
  // 규격 2 이전에 정리한 상세
  assert.deepEqual(homeSelectionNote({}), NO_HOMES);
  assert.deepEqual(note(), NO_HOMES);
});

test('집은 있는데 금액을 하나도 모르면 공고문을 보라고 한다', () => {
  // sale-1536: 층마다 분양가가 달라 집에 금액을 적지 않았다.
  assert.deepEqual(note(unit(), unit()), {
    title: null,
    text: '금액은 공고문에서 확인해 주세요',
  });
});

test('보증금 비율마다 금액을 보여주면 금액을 공고문에서 보라고 하지 않는다', () => {
  const shown = { showsDeposits: true };
  assert.equal(homeSelectionNote({ locations: [{ units: [unit()] }] }, shown), null);
  // 집을 정하는 방식을 알리는 안내는 그대로 둔다.
  assert.equal(
    homeSelectionNote(chosen('assignedLater', unit()), shown).text,
    '집과 금액은 선정된 뒤 안내돼요',
  );
});

test('금액을 하나라도 알면 알리지 않는다', () => {
  assert.equal(note(unit(), unit({ depositKrw: 1_000_000 })), null);
  assert.equal(note(unit({ salePriceKrw: 400_000_000 })), null);
  // 월세 0원도 아는 금액이다.
  assert.equal(note(unit({ monthlyRentKrw: 0 })), null);
});

const SUPPORT = [{ ratePercent: 50, maxKrw: 60_000_000, note: '보증금 1억 5천만원 이하' }];
const chosen = (homeSelection, ...units) => ({
  locations: units.length ? [{ units }] : [],
  brief: {
    lead: '서울에서 살 집을 구해요.',
    points: [{ label: '비용', text: '비용', source: { documentHash: 'notice', page: 1 } }],
    homeSelection,
    support: homeSelection === 'findOwn' ? SUPPORT : [],
  },
});

test('집을 직접 구하는 공고는 묶음 제목을 지원금으로 바꾼다', () => {
  assert.deepEqual(homeSelectionNote(chosen('findOwn')), {
    title: '얼마나 지원받나요?',
    text: '살 집은 신청자가 직접 구해요',
  });
});

test('지원 내용이 없으면 집을 직접 구한다고만 하고 제목은 그대로 둔다', () => {
  const detail = chosen('findOwn');
  assert.deepEqual(homeSelectionNote({ ...detail, brief: { ...detail.brief, support: [] } }), {
    title: null,
    text: '살 집은 신청자가 직접 구해요',
  });
});

test('선정된 뒤에 집이 정해지는 공고는 그렇게 알린다', () => {
  assert.deepEqual(homeSelectionNote(chosen('assignedLater')), {
    title: null,
    text: '집과 금액은 선정된 뒤 안내돼요',
  });
  // 단지만 알고 금액을 모를 때도 같다.
  assert.equal(
    homeSelectionNote(chosen('assignedLater', unit())).text,
    '집과 금액은 선정된 뒤 안내돼요',
  );
});

test('이유를 모르면 집 목록이 없다고만 한다', () => {
  assert.deepEqual(homeSelectionNote(chosen(null)), NO_HOMES);
  assert.deepEqual(homeSelectionNote(chosen('listed')), NO_HOMES);
});

test('금액을 아는 집이 있으면 고르는 방식보다 집을 먼저 믿는다', () => {
  const priced = unit({ depositKrw: 1_000_000 });
  for (const selection of ['findOwn', 'assignedLater', null]) {
    assert.equal(homeSelectionNote(chosen(selection, priced)), null);
    assert.equal(homeSelectionOf(chosen(selection, priced)), null);
  }
  assert.equal(homeSelectionOf(chosen('findOwn')), 'findOwn');
  assert.equal(homeSelectionOf({}), null);
});

test('모집 지역은 시도마다 묶는다', () => {
  // rent-21605
  const names = ['강동구', '금천구', '은평구'];
  const seoul = names.map((sigungu) => ({ sido: '서울특별시', sigungu }));
  assert.deepEqual(recruitRegions(seoul), [{ sido: '서울특별시', sigungus: names }]);
  assert.deepEqual(
    recruitRegions([
      ...seoul,
      { sido: '경기도', sigungu: '광주시' },
      { sido: '세종특별자치시', sigungu: null },
    ]),
    [
      { sido: '서울특별시', sigungus: names },
      { sido: '경기도', sigungus: ['광주시'] },
      { sido: '세종특별자치시', sigungus: [] },
    ],
  );
  // 시도 전체가 들어 있으면 시군구를 따로 적지 않는다.
  assert.deepEqual(recruitRegions([...seoul, { sido: '서울특별시', sigungu: null }]), [
    { sido: '서울특별시', sigungus: [] },
  ]);
  assert.deepEqual(recruitRegions([]), []);
});
