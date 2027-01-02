import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { pickHomeHighlights } from './pickHomeHighlights.ts';

const noon = Date.parse('2026-12-13T12:00:00+09:00');

const rental = (slug, fields) => ({
  slug,
  kind: '임대',
  title: '2026년 2차 행복주택 입주자 모집공고',
  supplier: 'SH',
  supplyType: '행복주택',
  noticeStatus: '',
  regions: ['서울특별시 서초구'],
  announceDate: '2026-11-20',
  startsOn: '2026-12-10',
  endsOn: '2026-12-16',
  officialUrl: null,
  pdfStatus: 'parsed',
  ...fields,
});
const catalogSale = (slug, fields) =>
  rental(slug, {
    kind: '분양',
    title: '안산신길2 B-1블록 공공분양주택',
    supplier: 'LH',
    supplyType: '분양주택',
    regions: ['경기도 안산시'],
    ...fields,
  });
const sale = (id, fields) => ({
  id,
  title: '트리븐 가흥',
  kind: '민영',
  region: '경상북도|영주시',
  location: '경북 영주시 가흥동',
  totalUnits: 765,
  announceDate: '2026-11-20',
  application: { startsOn: '2026-12-14', endsOn: '2026-12-16' },
  special: null,
  firstRank: [],
  secondRank: [],
  winnersOn: null,
  houseTypes: [{ topPriceManwon: 60000, newlywedUnits: 0, newbornUnits: 0 }],
  catalogSlugs: [],
  ...fields,
});
const snapshot = (...notices) => ({ fetchedAt: '', notices });
const pick = (fields) =>
  pickHomeHighlights({
    catalog: [],
    facts: [],
    snapshot: null,
    household: null,
    now: noon,
    ...fields,
  });
const sections = (groups) => groups.map(({ section }) => section);
const all = (groups) => groups.flatMap(({ items }) => items);

test('puts a rental closing in three days under closing soon', () => {
  const groups = pick({ catalog: [rental('sh-1')] });
  assert.deepEqual(groups, [
    {
      section: 'closing',
      total: 1,
      items: [
        {
          key: 'sh-1',
          href: '/housing/sh-1',
          title: '행복주택',
          kind: '임대',
          typeLabel: '행복주택',
          location: '서울 서초구',
          prices: [],
          area: null,
          units: null,
          target: null,
          forNewlyweds: false,
          opensOn: '2026-12-10',
          closesOn: '2026-12-16',
          date: '2026-12-16',
          days: 3,
          desiredRegion: false,
        },
      ],
    },
  ]);
});

test('puts a sale opening tomorrow under opening soon', () => {
  const [group] = pick({ snapshot: snapshot(sale('1')) });
  assert.equal(group.section, 'opening');
  const [item] = group.items;
  assert.equal(item.href, '/housing/sales/1');
  assert.equal(item.kind, '분양');
  assert.equal(item.typeLabel, '민영분양');
  assert.deepEqual(item.prices, [{ label: '분양가', amount: '6억원부터' }]);
  assert.equal(item.units, '765세대');
  assert.equal(item.date, '2026-12-14');
  assert.equal(item.days, 1);
});

test('puts a freshly announced notice that is neither under new', () => {
  const [group] = pick({
    catalog: [
      rental('sh-1', { announceDate: '2026-12-11', startsOn: '2026-12-28', endsOn: '2026-12-31' }),
    ],
  });
  assert.equal(group.section, 'new');
  assert.equal(group.items[0].date, '2026-12-11');
  assert.equal(group.items[0].days, -2);
});

test('lists a notice in the first section it fits only', () => {
  const groups = pick({
    catalog: [rental('sh-1', { announceDate: '2026-12-12', endsOn: '2026-12-15' })],
  });
  assert.deepEqual(sections(groups), ['closing']);
});

test('leaves out notices beyond seven days and closed ones', () => {
  assert.deepEqual(pick({ catalog: [rental('late', { endsOn: '2026-12-21' })] }), []);
  assert.deepEqual(sections(pick({ catalog: [rental('edge', { endsOn: '2026-12-20' })] })), [
    'closing',
  ]);
  assert.deepEqual(pick({ catalog: [rental('over', { endsOn: '2026-12-12' })] }), []);
  assert.deepEqual(
    pick({
      snapshot: snapshot(
        sale('1', {
          announceDate: '2026-12-10',
          application: { startsOn: '2026-12-11', endsOn: '2026-12-12' },
        }),
      ),
    }),
    [],
  );
  assert.deepEqual(
    pick({
      snapshot: snapshot(
        sale('2', { application: { startsOn: '2026-12-21', endsOn: '2026-12-23' } }),
      ),
    }),
    [],
  );
});

test('keeps a rental with an unknown start date when it closes soon', () => {
  const [group] = pick({ catalog: [rental('sh-1', { startsOn: null, endsOn: '2026-12-15' })] });
  assert.equal(group.section, 'closing');
  assert.equal(group.items[0].days, 2);
});

test('counts days in Korean time just after midnight', () => {
  const [group] = pick({
    catalog: [rental('sh-1', { endsOn: '2026-12-13' })],
    now: Date.parse('2026-12-13T00:30:00+09:00'),
  });
  assert.equal(group.section, 'closing');
  assert.equal(group.items[0].days, 0);
});

test('shows a sale linked to a catalog notice once', () => {
  const groups = pick({
    snapshot: snapshot(sale('1', { catalogSlugs: ['lh-1'] })),
    catalog: [catalogSale('lh-1', { startsOn: '2026-12-14' })],
  });
  assert.deepEqual(
    all(groups).map(({ href }) => href),
    ['/housing/sales/1'],
  );
});

test('still lists sales without the catalog, and rentals without Applyhome', () => {
  assert.equal(all(pick({ catalog: null, snapshot: snapshot(sale('1')) })).length, 1);
  assert.equal(all(pick({ catalog: [rental('sh-1')], snapshot: null })).length, 1);
  assert.deepEqual(pick({ catalog: null, snapshot: null }), []);
});

test('lists a catalog sale with its sale kind', () => {
  const [item] = all(pick({ catalog: [catalogSale('lh-1')] }));
  assert.equal(item.href, '/housing/lh-1');
  assert.equal(item.kind, '분양');
  assert.equal(item.typeLabel, '공공분양');
});

test('sorts by date, then newlywed supply first', () => {
  const groups = pick({
    catalog: [
      rental('later', { endsOn: '2026-12-18' }),
      rental('plain', { title: '가 행복주택' }),
      rental('newlywed', { title: '하 신혼부부 매입임대' }),
    ],
  });
  assert.deepEqual(
    all(groups).map(({ key }) => key),
    ['newlywed', 'plain', 'later'],
  );
  assert.equal(all(groups)[0].target, '신혼부부 대상');
});

test('lists the newest announcement first under new', () => {
  const far = { startsOn: '2026-12-28', endsOn: '2026-12-31' };
  const groups = pick({
    catalog: [
      rental('older', { ...far, announceDate: '2026-12-08' }),
      rental('newer', { ...far, announceDate: '2026-12-12' }),
    ],
  });
  assert.deepEqual(
    all(groups).map(({ key }) => key),
    ['newer', 'older'],
  );
});

test('describes the newlywed supply of a sale', () => {
  const [withUnits] = all(
    pick({
      snapshot: snapshot(
        sale('1', { houseTypes: [{ topPriceManwon: 1, newlywedUnits: 40, newbornUnits: 0 }] }),
      ),
    }),
  );
  assert.equal(withUnits.target, '신혼부부 특공');
  const [town] = all(pick({ catalog: [catalogSale('lh-1', { title: '계양 신혼희망타운' })] }));
  assert.equal(town.target, '신혼부부 대상');
  const [none] = all(pick({ snapshot: snapshot(sale('2')) }));
  assert.equal(none.target, null);
});

test('cuts each section to five and reports the total', () => {
  const [group] = pick({
    snapshot: snapshot(...Array.from({ length: 7 }, (_, index) => sale(String(index)))),
  });
  assert.equal(group.items.length, 5);
  assert.equal(group.total, 7);
});

test('marks notices in a desired region', () => {
  const household = {
    desired_regions: ['서울특별시'],
    applicant_residence_province: null,
    partner_residence_province: null,
  };
  assert.equal(all(pick({ catalog: [rental('sh-1')], household }))[0].desiredRegion, true);
  assert.equal(all(pick({ snapshot: snapshot(sale('1')), household }))[0].desiredRegion, false);
  assert.equal(all(pick({ catalog: [rental('sh-1')] }))[0].desiredRegion, false);
});

test('lists a notice that opens later today under opening soon', () => {
  const notice = rental('sh-1', {
    startsOn: '2026-12-13',
    endsOn: '2026-12-15',
    pdfUrl: 'https://www.i-sh.co.kr/a.pdf',
    pdfHash: 'a'.repeat(64),
  });
  const facts = [
    {
      notice_slug: 'sh-1',
      document_version: housingDocumentVersion(notice),
      organized_at: '',
      facts: {
        application: { opensAt: '2026-12-13T15:00', closesAt: '2026-12-15T18:00' },
        regions: [{ sido: '서울특별시', sigungu: '서초구' }],
        targetGroups: [],
        tenure: null,
      },
    },
  ];
  const [before] = pick({ catalog: [notice], facts });
  assert.equal(before.section, 'opening');
  assert.equal(before.items[0].days, 0);
  const [after] = pick({ catalog: [notice], facts, now: Date.parse('2026-12-13T16:00:00+09:00') });
  assert.equal(after.section, 'closing');
  assert.equal(after.items[0].days, 2);
});

test('opens the organized detail and keeps two sales of one notice apart', () => {
  const notice = catalogSale('lh-1', {
    pdfUrl: 'https://example.test/a.pdf',
    pdfHash: 'a'.repeat(64),
  });
  const items = all(
    pick({
      snapshot: snapshot(
        sale('1', { catalogSlugs: ['lh-1'] }),
        sale('2', { catalogSlugs: ['lh-1'] }),
      ),
      catalog: [notice],
      briefs: [{ notice_slug: 'lh-1', document_version: housingDocumentVersion(notice) }],
    }),
  );
  assert.deepEqual(
    items.map(({ key, href }) => [key, href]),
    [
      ['applyhome-1', '/housing/lh-1'],
      ['applyhome-2', '/housing/lh-1'],
    ],
  );
});

const card = (amount) => ({
  prices: [{ label: '보증금', amount }],
  area: '42~49㎡',
  recruitUnits: 1200,
});

test('leads with a priced notice for newlyweds and keeps the rest in deadline order', () => {
  const [group] = pick({
    catalog: [
      rental('today', { endsOn: '2026-12-13' }),
      rental('unpriced', { title: '신혼부부 매입임대', endsOn: '2026-12-14' }),
      rental('couple', { title: '신혼희망타운', endsOn: '2026-12-17' }),
    ],
    cards: { today: card('100만원'), couple: card('200만원') },
  });
  assert.deepEqual(
    group.items.map(({ key }) => key),
    ['couple', 'today', 'unpriced'],
  );
  assert.equal(group.items[0].units, '1,200호');
  assert.equal(group.items[0].area, '42~49㎡');
});

test('prices a catalog sale from its organized notice', () => {
  const [item] = all(
    pick({
      catalog: [catalogSale('lh-1')],
      cards: {
        'lh-1': {
          prices: [{ label: '분양가', amount: '4억원부터' }],
          area: null,
          recruitUnits: 54,
        },
      },
    }),
  );
  assert.deepEqual(item.prices, [{ label: '분양가', amount: '4억원부터' }]);
  assert.equal(item.units, '54세대');
});

test('names who can apply when newlyweds cannot, unless anyone can', () => {
  const withTargets = (targetGroups) => {
    const notice = rental('sh-1', { pdfUrl: 'https://e.test/a.pdf', pdfHash: 'a'.repeat(64) });
    const facts = [
      {
        notice_slug: 'sh-1',
        document_version: housingDocumentVersion(notice),
        organized_at: '',
        facts: {
          application: { opensAt: '2026-12-10', closesAt: '2026-12-15' },
          regions: [{ sido: '서울특별시', sigungu: null }],
          targetGroups,
          tenure: null,
        },
      },
    ];
    return all(pick({ catalog: [notice], facts }))[0].target;
  };
  assert.equal(withTargets(['고령자']), '고령자 대상');
  assert.equal(withTargets(['대학생', '청년', '한부모가족']), '청년 대상');
  assert.equal(withTargets(['일반', '고령자']), null);
  assert.equal(withTargets(['고령자', '예비신혼부부']), '신혼부부 대상');
});
