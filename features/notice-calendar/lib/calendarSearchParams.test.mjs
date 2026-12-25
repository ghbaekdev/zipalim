import assert from 'node:assert/strict';
import test from 'node:test';

import {
  calendarHref,
  calendarSearchParams,
  clearCalendarFilters,
  filterCalendarNotices,
  hasCalendarFilter,
  moveToMonth,
  shiftMonth,
  toCalendarSearch,
  usableCalendarView,
} from './calendarSearchParams.ts';

const today = '2026-12-15';
const params = (query) => new URLSearchParams(query);
const defaults = {
  month: '2026-12',
  date: '2026-12-15',
  kind: null,
  region: null,
  saved: false,
  conditions: false,
};

test('아무 값도 없으면 이번 달과 오늘', () => {
  assert.deepEqual(calendarSearchParams(params(''), today), defaults);
});

test('다른 달에서 date가 없으면 1일', () => {
  assert.equal(calendarSearchParams(params('month=2027-01'), today).date, '2027-01-01');
});

test('잘못된 값은 버린다', () => {
  assert.equal(calendarSearchParams(params('month=2026-13'), today).month, '2026-12');
  assert.equal(
    calendarSearchParams(params('month=2026-02&date=2026-02-31'), today).date,
    '2026-02-01',
  );
  assert.equal(
    calendarSearchParams(params('month=2026-12&date=2027-01-05'), today).date,
    '2026-12-15',
  );
  const view = calendarSearchParams(params('kind=매매&region=화성&saved=yes&conditions=1'), today);
  assert.equal(view.kind, null);
  assert.equal(view.region, null);
  assert.equal(view.saved, false);
  assert.equal(view.conditions, false);
});

test('month 없이 date만 오면 그 날짜의 달', () => {
  const view = calendarSearchParams(params('date=2027-01-05'), today);
  assert.equal(view.month, '2027-01');
  assert.equal(view.date, '2027-01-05');
});

test('month가 잘못돼도 date가 맞으면 date의 달', () => {
  const view = calendarSearchParams(params('month=2026-13&date=2027-01-05'), today);
  assert.equal(view.month, '2027-01');
  assert.equal(view.date, '2027-01-05');
});

test('올바른 필터 값은 읽는다', () => {
  assert.deepEqual(
    calendarSearchParams(params('kind=분양&region=경기도&saved=on&conditions=on'), today),
    { ...defaults, kind: '분양', region: '경기도', saved: true, conditions: true },
  );
});

test('기본값은 주소에 쓰지 않는다', () => {
  assert.equal(toCalendarSearch(defaults, today).toString(), '');
  assert.equal(
    toCalendarSearch(
      { ...defaults, month: '2027-01', date: '2027-01-01', saved: true },
      today,
    ).toString(),
    'month=2027-01&saved=on',
  );
  assert.equal(
    toCalendarSearch(
      { ...defaults, date: '2026-12-20', kind: '임대', region: '경기도' },
      today,
    ).toString(),
    new URLSearchParams('date=2026-12-20&kind=임대&region=경기도').toString(),
  );
  assert.equal(
    toCalendarSearch({ ...defaults, conditions: true }, today).toString(),
    'conditions=on',
  );
});

test('주소로 쓰고 다시 읽으면 같은 화면이다', () => {
  const views = [
    defaults,
    { ...defaults, date: '2026-12-20' },
    { ...defaults, month: '2027-01', date: '2027-01-01' },
    { ...defaults, month: '2027-01', date: '2027-01-15' },
    { ...defaults, month: '2026-11', date: '2026-11-30', kind: '임대' },
    {
      month: '2027-02',
      date: '2027-02-28',
      kind: '분양',
      region: '경기도',
      saved: true,
      conditions: true,
    },
  ];
  for (const view of views) {
    assert.deepEqual(calendarSearchParams(toCalendarSearch(view, today), today), view);
  }
});

test('캘린더 주소: 기본 화면이면 경로만', () => {
  assert.equal(calendarHref(defaults, today), '/calendar');
  assert.equal(
    calendarHref({ ...defaults, date: '2026-12-20', saved: true }, today),
    '/calendar?date=2026-12-20&saved=on',
  );
});

test('달 더하기는 해를 넘긴다', () => {
  assert.equal(shiftMonth('2026-12', 1), '2027-01');
  assert.equal(shiftMonth('2027-01', -1), '2026-12');
  assert.equal(shiftMonth('2026-05', 1), '2026-06');
});

test('달을 옮기면 이번 달은 오늘, 다른 달은 1일을 고르고 필터는 남긴다', () => {
  const view = { ...defaults, date: '2026-12-20', kind: '임대', saved: true };
  assert.deepEqual(moveToMonth(view, '2027-01', today), {
    ...view,
    month: '2027-01',
    date: '2027-01-01',
  });
  assert.equal(
    moveToMonth({ ...view, month: '2027-01', date: '2027-01-09' }, '2026-12', today).date,
    today,
  );
});

test('필터 초기화는 달과 날짜를 남긴다', () => {
  const view = {
    month: '2027-01',
    date: '2027-01-09',
    kind: '분양',
    region: '경기도',
    saved: true,
    conditions: true,
  };
  const cleared = clearCalendarFilters(view);
  assert.deepEqual(cleared, { ...defaults, month: '2027-01', date: '2027-01-09' });
  assert.equal(hasCalendarFilter(cleared), false);
  for (const key of ['kind', 'region', 'saved', 'conditions']) {
    assert.equal(hasCalendarFilter({ ...cleared, [key]: view[key] }), true, key);
  }
});

test('쓸 수 없는 필터는 끈다', () => {
  const view = { ...defaults, kind: '임대', saved: true, conditions: true };
  const range = { from: '2026-10', to: '2027-03' };
  const usable = (options) => usableCalendarView(view, { range, today, ...options });
  assert.deepEqual(usable({ canFilterSaved: true, canFilterConditions: true }), view);
  assert.deepEqual(usable({ canFilterSaved: false, canFilterConditions: true }), {
    ...view,
    saved: false,
  });
  assert.deepEqual(usable({ canFilterSaved: true, canFilterConditions: false }), {
    ...view,
    conditions: false,
  });
});

test('일정이 있는 범위 밖의 달은 이번 달로 바꾼다', () => {
  const usable = (month) =>
    usableCalendarView(
      { ...defaults, month, date: `${month}-07`, region: '경기도' },
      {
        range: { from: '2026-10', to: '2027-03' },
        today,
        canFilterSaved: true,
        canFilterConditions: true,
      },
    );
  assert.deepEqual(usable('2030-01'), { ...defaults, region: '경기도' });
  assert.deepEqual(usable('2026-09'), { ...defaults, region: '경기도' });
  assert.equal(usable('2026-10').date, '2026-10-07');
  assert.equal(usable('2027-03').date, '2027-03-07');
});

const notice = (key, kind, regions, saved, matchesConditions, match = null) => ({
  key,
  kind,
  regions,
  saved,
  matchesConditions,
  match,
});

test('필터: 종류, 시·도, 관심 공고만, 내 조건', () => {
  const all = [
    notice('a', '임대', ['경기도|화성시'], true, true),
    notice('b', '분양', ['경기도'], false, true),
    notice('c', '분양', ['서울특별시|서초구'], true, false),
    notice('d', '임대', ['경기도북부|고양시'], false, false),
  ];
  const off = { kind: null, region: null, saved: false, conditions: false };
  const keys = (view) => filterCalendarNotices(all, { ...off, ...view }).map((n) => n.key);
  assert.deepEqual(keys({}), ['a', 'b', 'c', 'd']);
  assert.deepEqual(keys({ kind: '분양' }), ['b', 'c']);
  assert.deepEqual(keys({ region: '경기도' }), ['a', 'b']);
  assert.deepEqual(keys({ saved: true }), ['a', 'c']);
  assert.deepEqual(keys({ conditions: true }), ['a', 'b']);
  assert.deepEqual(keys({ kind: '임대', region: '경기도', saved: true, conditions: true }), ['a']);
});

test('필터: 상세가 맞지 않는다고 한 공고는 내 조건에서 뺀다', () => {
  const all = ['blocked', 'check', null].map((tone) =>
    notice(tone, '임대', [], false, true, tone && { tone, headline: '' }),
  );
  const view = { kind: null, region: null, saved: false, conditions: true };
  assert.deepEqual(
    filterCalendarNotices(all, view).map(({ key }) => key),
    ['check', null],
  );
});
