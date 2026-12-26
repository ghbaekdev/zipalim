import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { incomeNotices } from './incomeNotices.fixture.mjs';
import { pickCostNotices, pickIncomeNotices } from './pickArticleNotices.ts';

const now = Date.parse('2026-12-27T12:00:00+09:00');
const HAPPY = 'rent-21693';
const PURCHASED = 'lh-2015122300021202';
const JEONSE = 'sh-315160';
const SALE = 'sale-2026000652';

function entry(slug, { from, closesAt = '2026-12-30T16:00', version, ...fields }) {
  const notice = {
    slug,
    kind: '임대',
    title: slug,
    supplier: 'LH',
    supplyType: '행복주택',
    pdfStatus: 'parsed',
    pdfUrl: `https://example.com/${slug}.pdf`,
    pdfHash: slug,
    regions: [],
    announceDate: '2026-12-15',
    startsOn: null,
    endsOn: null,
    ...fields,
  };
  const row = {
    notice_slug: slug,
    document_version: version ?? housingDocumentVersion(notice),
    facts: {
      ...incomeNotices[from].facts,
      application: { opensAt: '2026-12-20', closesAt, methods: [] },
    },
  };
  const brief = { ...row, supplyTracks: incomeNotices[from].tracks };
  return { notice, row, brief };
}
const pick = (...entries) =>
  pickIncomeNotices(
    { notices: entries.map(({ notice }) => notice), details: entries.map(({ row }) => row), now },
    entries.map(({ brief }) => brief),
  );
const slugs = (...entries) => pick(...entries).map(({ slug }) => slug);
const purchased = { from: PURCHASED, supplyType: '매입임대' };
const jeonse = { from: JEONSE, supplyType: '장기전세주택', supplier: 'SH' };

test('open notices come first in deadline order, then recently ended ones', () => {
  assert.deepEqual(
    slugs(
      entry('ended', { ...jeonse, closesAt: '2026-12-10' }),
      entry('later', { ...purchased, closesAt: '2027-01-06' }),
      entry('sooner', { from: HAPPY, closesAt: '2026-12-29' }),
    ),
    ['sooner', 'later', 'ended'],
  );
});

test('the same rule from the same supplier is listed once', () => {
  assert.deepEqual(slugs(entry('a', purchased), entry('b', purchased), entry('c', purchased)), [
    'a',
  ]);
});

test('one housing group takes at most two rows', () => {
  assert.deepEqual(
    slugs(
      entry('a', { from: HAPPY, supplier: 'LH' }),
      entry('b', { from: HAPPY, supplier: 'SH' }),
      entry('c', { from: HAPPY, supplier: 'GH' }),
    ),
    ['a', 'b'],
  );
});

test('old, outdated, cancelled and duplicate notices are left out', () => {
  assert.deepEqual(
    slugs(
      entry('old', { ...jeonse, announceDate: '2026-06-01', closesAt: '2026-06-10' }),
      entry('outdated', { from: HAPPY, version: 'before-correction' }),
      entry('cancelled', { ...purchased, pdfStatus: 'cancelled' }),
      entry('duplicate', { from: SALE, kind: '분양', supplyType: '민영', duplicateOf: 'x' }),
    ),
    [],
  );
  assert.deepEqual(slugs(), []);
});

test('homes only for people with limited mobility are left out', () => {
  const title = '신혼희망타운 행복주택(주거약자용) 예비입주자 모집';
  assert.deepEqual(slugs(entry('a', { from: HAPPY, title })), []);
});

test('a row carries what the table shows', () => {
  const [row] = pick(entry('a', { from: HAPPY, title: '서울공릉 행복주택' }));
  assert.deepEqual(row, {
    slug: 'a',
    title: '서울공릉 행복주택',
    supplier: 'LH',
    kindLabel: '행복주택',
    status: '접수 중',
    opensOn: '2026-12-20',
    closesOn: '2026-12-30',
    value: {
      single: { min: 6452897, max: 6452897 },
      dual: { min: 7626151, max: 7626151 },
    },
  });
});

test('an article about one group takes only that group and fills the table with it', () => {
  const entries = ['LH', 'SH', 'GH'].map((supplier) => entry(supplier, { from: HAPPY, supplier }));
  const other = entry('other', purchased);
  const source = {
    notices: [...entries, other].map(({ notice }) => notice),
    details: [...entries, other].map(({ row }) => row),
    now,
    groups: ['행복주택'],
  };
  const rows = pickIncomeNotices(
    source,
    entries.map(({ brief }) => brief),
  );
  assert.deepEqual(
    rows.map(({ slug }) => slug),
    ['LH', 'SH', 'GH'],
  );
});

test('costs come from the current document only', () => {
  const { notice, row } = entry('a', { from: HAPPY });
  const home = {
    notice_slug: 'a',
    document_version: row.document_version,
    locations: [
      { units: [{ supplyType: '신혼부부', depositKrw: 84000000, monthlyRentKrw: 336000 }] },
    ],
  };
  const source = { notices: [notice], details: [row], now };
  assert.deepEqual(pickCostNotices(source, [home])[0].value, {
    deposit: { min: 84000000, max: 84000000 },
    rent: { min: 336000, max: 336000 },
  });
  assert.deepEqual(pickCostNotices(source, [{ ...home, document_version: 'old' }]), []);
});
