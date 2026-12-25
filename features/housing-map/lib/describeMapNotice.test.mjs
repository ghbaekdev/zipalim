import assert from 'node:assert/strict';
import test from 'node:test';

import {
  describeMapNotice,
  formatDistance,
  formatKrw,
  formatNoticePeriod,
  noticeTiming,
  placeArea,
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

test('noticeTiming passes the countdown of a notice that is not closed', () => {
  const countdown = { text: 'D-11', urgent: false };
  assert.equal(noticeTiming({ status: '접수 중', closesOn: '2026-12-24', countdown }), countdown);
  assert.equal(noticeTiming({ status: '접수 중', closesOn: null, countdown: null }), null);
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
  assert.deepEqual(noticeTiming({ status: '접수 종료', closesOn: '2026-12-03', countdown: null }), {
    text: '12. 3. 마감',
    urgent: false,
  });
  assert.equal(noticeTiming({ status: '접수 종료', closesOn: null, countdown: null }), null);
});
