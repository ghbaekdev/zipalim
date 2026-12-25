import assert from 'node:assert/strict';
import test from 'node:test';

import {
  describeMapNotice,
  formatDistance,
  formatKrw,
  formatNoticePeriod,
  noticeTiming,
  placeArea,
  placeUnitCount,
  recruitText,
} from './describeMapNotice.ts';

const unit = (values) => ({
  supplyType: '일반',
  houseType: '20A',
  exclusiveAreaM2: null,
  supplyAreaM2: null,
  count: null,
  depositKrw: null,
  monthlyRentKrw: null,
  salePriceKrw: null,
  ...values,
});

const place = (address, units) => ({
  name: '단지',
  address,
  position: { lat: 37.5, lng: 127 },
  approximate: false,
  station: null,
  units,
  sourcePage: null,
});

test('formatKrw writes 억 and 만 without trailing zeros', () => {
  assert.equal(formatKrw(120_000_000), '1억 2,000만');
  assert.equal(formatKrw(100_000_000), '1억');
  assert.equal(formatKrw(50_000_000), '5,000만');
  assert.equal(formatKrw(480_000), '48만');
  assert.equal(formatKrw(1_620_000_000), '16억 2,000만');
});

test('placeArea keeps the district and dong, not the lot number', () => {
  assert.equal(placeArea('서울특별시 서초구 방배동 1955'), '서초구 방배동');
  assert.equal(placeArea('서울특별시 동작구 123-4'), '동작구');
  assert.equal(placeArea('세종'), '세종');
  assert.equal(placeArea('경기도 과천시 주암동, 63'), '과천시 주암동');
});

test('describeMapNotice summarises a rental by place, units, area and cost', () => {
  const notice = {
    kind: '임대',
    recruitUnits: 13,
    places: [
      place('서울특별시 서초구 방배동 1955', [
        unit({ exclusiveAreaM2: 20.4, count: 2, depositKrw: 50_000_000, monthlyRentKrw: 250_000 }),
        unit({
          exclusiveAreaM2: 41.35,
          count: 7,
          depositKrw: 126_000_000,
          monthlyRentKrw: 510_000,
        }),
      ]),
      place('서울특별시 동작구 사당동 1', [unit({ count: 4 })]),
    ],
  };
  assert.deepEqual(describeMapNotice(notice), [
    '서초구 방배동 외 1곳 · 13호 · 20~41㎡',
    '보증금 5,000만원부터 · 월 25만원부터',
  ]);
  assert.equal(placeUnitCount(notice.places[0]), 9);
  assert.equal(placeUnitCount(place('서울 강남구', [unit({})])), null);
});

test('describeMapNotice shows the sale price range and leaves unknown values out', () => {
  const notice = {
    kind: '분양',
    recruitUnits: null,
    places: [place('서울특별시 서초구 방배동', [unit({ salePriceKrw: 1_620_000_000 })])],
  };
  assert.deepEqual(describeMapNotice(notice), ['서초구 방배동', '분양가 16억 2,000만원']);
  assert.deepEqual(
    describeMapNotice({ kind: '임대', recruitUnits: null, places: [place('서울 강남구', [])] }),
    ['강남구', ''],
  );
});

test('describeMapNotice says from when only the lowest sale prices are stored', () => {
  const notice = (listsLowestOnly, prices) => ({
    kind: '분양',
    recruitUnits: null,
    listsLowestOnly,
    places: [
      place(
        '서울특별시 서초구 방배동',
        prices.map((salePriceKrw) => unit({ salePriceKrw })),
      ),
    ],
  });
  const cost = (value) => describeMapNotice(value)[1];
  assert.equal(cost(notice(true, [467_620_000, 600_000_000])), '분양가 4억 6,762만원부터');
  assert.equal(cost(notice(true, [467_620_000])), '분양가 4억 6,762만원부터');
  assert.equal(cost(notice(true, [null, 467_620_000])), '분양가 4억 6,762만원부터');
  assert.equal(cost(notice(false, [467_620_000, 600_000_000])), '분양가 4억 6,762만원부터');
  assert.equal(cost(notice(true, [null])), '');
});

test('noticeTiming counts days to the deadline or shows the start date', () => {
  const today = '2026-12-13';
  assert.deepEqual(noticeTiming({ status: '접수 중', closesOn: '2026-12-24' }, today), {
    text: 'D-11',
    urgent: true,
  });
  assert.deepEqual(noticeTiming({ status: '접수 중', closesOn: today }, today), {
    text: 'D-day',
    urgent: true,
  });
  assert.deepEqual(noticeTiming({ status: '접수 예정', opensOn: '2026-12-21' }, today), {
    text: '12. 21. 시작',
    urgent: false,
  });
  assert.equal(noticeTiming({ status: '접수 중', closesOn: null }, today), null);
});

test('formatNoticePeriod adds weekdays', () => {
  assert.equal(formatNoticePeriod('2026-12-16', '2026-12-24'), '12. 16.(수) ~ 12. 24.(목)');
  assert.equal(formatNoticePeriod(null, '2026-12-24'), '12. 24.(목) 마감');
  assert.equal(formatNoticePeriod(null, null), null);
  assert.equal(formatNoticePeriod('2026-12-28', '2026-12-28'), '12. 28.(월) 하루');
});

test('formatDistance switches to km from 1,000m', () => {
  assert.equal(formatDistance(310), '310m');
  assert.equal(formatDistance(1240), '1.2km');
});

test('noticeTiming shows the closing date of a closed notice without urgency', () => {
  const today = '2026-12-13';
  assert.deepEqual(
    noticeTiming({ status: '접수 종료', opensOn: null, closesOn: '2026-12-03' }, today),
    { text: '12. 3. 마감', urgent: false },
  );
  assert.equal(noticeTiming({ status: '접수 종료', opensOn: null, closesOn: null }, today), null);
});

test('recruitText says when a rental counts its reserves', () => {
  const recruit = (count, fields = {}) =>
    recruitText({
      kind: '임대',
      recruitUnits: 6,
      places: [place('A', [unit({ count })])],
      ...fields,
    });
  assert.equal(recruit(2), '6호(예비 포함)');
  assert.equal(recruit(6), '6호');
  assert.equal(recruit(null), '6호');
  assert.equal(recruit(2, { places: [] }), '6호');
  assert.equal(recruit(2, { kind: '분양' }), '6세대');
  assert.equal(recruit(2, { recruitUnits: null }), null);
});

test('a sale starts from the lowest price of the notice, below the top price of each type', () => {
  const notice = (minSalePriceKrw) => ({
    kind: '분양',
    recruitUnits: 394,
    listsLowestOnly: false,
    minSalePriceKrw,
    places: [
      place('A', [unit({ salePriceKrw: 508_010_000 }), unit({ salePriceKrw: 725_150_000 })]),
    ],
  });
  assert.equal(describeMapNotice(notice(467_620_000))[1], '분양가 4억 6,762만원부터');
  assert.equal(describeMapNotice(notice(null))[1], '분양가 5억 801만원부터');
});

test('describeMapNotice never writes a zero rent or a range of one value', () => {
  const jeonse = unit({ depositKrw: 300_000_000, monthlyRentKrw: 0 });
  const rental = (units, tenure) => ({
    kind: '임대',
    tenure,
    recruitUnits: null,
    places: [place('서울특별시 강남구 역삼동 1', units)],
  });
  assert.equal(describeMapNotice(rental([jeonse], '전세'))[1], '전세 3억원');
  assert.equal(describeMapNotice(rental([jeonse], null))[1], '보증금 3억원');
  const area = (...values) =>
    describeMapNotice(
      rental(
        values.map((exclusiveAreaM2) => unit({ exclusiveAreaM2 })),
        null,
      ),
    )[0];
  assert.equal(area(60.1, 60.4), '강남구 역삼동 · 60㎡');
  assert.equal(area(59.6, 60.2), '강남구 역삼동 · 59~60㎡');
  assert.equal(area(59.6, null), '강남구 역삼동 · 59㎡');
});
