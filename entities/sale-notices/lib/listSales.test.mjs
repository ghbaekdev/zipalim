import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../housing-notices/lib/housingDocuments.ts';
import { listSales } from './listSales.ts';

const noon = Date.parse('2026-12-13T12:00:00+09:00');
const sale = (fields) => ({
  id: '1',
  title: '트리븐 가흥',
  kind: '민영',
  region: '경상북도|영주시',
  location: '경북 영주시 가흥동',
  totalUnits: 765,
  announceDate: '2026-11-20',
  application: { startsOn: '2026-12-10', endsOn: '2026-12-13' },
  special: { startsOn: '2026-12-10', endsOn: '2026-12-10' },
  firstRank: [
    { area: '해당지역', startsOn: '2026-12-11', endsOn: '2026-12-11' },
    { area: '기타지역', startsOn: '2026-12-12', endsOn: '2026-12-12' },
  ],
  secondRank: [],
  winnersOn: '2026-12-20',
  houseTypes: [
    { topPriceManwon: 60000, newlywedUnits: 40, newbornUnits: 30 },
    { topPriceManwon: 52700, newlywedUnits: 5, newbornUnits: 0 },
    { topPriceManwon: null, newlywedUnits: 0, newbornUnits: 0 },
  ],
  catalogSlugs: [],
  ...fields,
});
const item = (slug, fields) => ({
  slug,
  kind: '분양',
  title: '안산신길2 B-1블록 공공분양주택',
  supplier: 'LH',
  supplyType: '분양주택',
  noticeStatus: '',
  regions: ['경기도'],
  announceDate: '2026-12-01',
  startsOn: '2026-12-10',
  endsOn: '2026-12-20',
  pdfStatus: 'parsed',
  ...fields,
});
const list = (fields) =>
  listSales({ snapshot: null, catalog: [], household: null, now: noon, ...fields });
const snapshot = (...notices) => ({ fetchedAt: '', notices });
const hrefs = (fields) => list(fields).map(({ href }) => href);

test('describes an Applyhome sale', () => {
  assert.deepEqual(list({ snapshot: snapshot(sale()) }), [
    {
      href: '/housing/sales/1',
      source: { applyhomeId: '1' },
      title: '트리븐 가흥',
      kind: '민영',
      regions: ['경상북도|영주시'],
      location: '경북 영주시 가흥동',
      status: '접수 중',
      opensOn: '2026-12-10',
      closesOn: '2026-12-13',
      announceDate: '2026-11-20',
      isNew: false,
      totalUnits: 765,
      minPriceManwon: 52700,
      newlywed: '신혼부부 특공 45세대 · 신생아 특공 30세대',
      hasNewlywedUnits: true,
      schedule: ['특별공급 12.10', '1순위 12.11', '발표 12.20'],
      marks: [],
    },
  ]);
});

test('follows the Korean date at both ends of the application period', () => {
  const statusAt = (time) =>
    list({ snapshot: snapshot(sale()), now: Date.parse(`${time}+09:00`) })[0].status;
  assert.equal(statusAt('2026-12-09T23:59:59'), '접수 예정');
  assert.equal(statusAt('2026-12-10T00:00:00'), '접수 중');
  assert.equal(statusAt('2026-12-13T23:59:59'), '접수 중');
  assert.equal(statusAt('2026-12-14T00:00:00'), '마감');
});

test('shows catalog sales even without the Applyhome snapshot', () => {
  const [town, plain] = list({
    catalog: [item('lh-1', { title: '인천계양 A17블록 신혼희망타운(공공분양)' }), item('lh-2')],
  });
  assert.equal(town.href, '/housing/lh-1');
  assert.deepEqual(town.source, { catalogSlug: 'lh-1' });
  assert.equal(town.kind, '신혼희망타운');
  assert.equal(town.hasNewlywedUnits, true);
  assert.equal(plain.kind, '공공분양');
  assert.equal(plain.hasNewlywedUnits, false);
  assert.equal(plain.newlywed, null);
  assert.equal(plain.status, '접수 중');
  assert.equal(plain.closesOn, '2026-12-20');
  assert.deepEqual(plain.schedule, ['접수 12.10 ~ 12.20']);
});

test('leaves out rentals, cancelled notices and superseded ones', () => {
  assert.deepEqual(
    hrefs({
      catalog: [
        item('rent-1', { kind: '임대' }),
        item('lh-1', { pdfStatus: 'cancelled' }),
        item('lh-2', { duplicateOf: 'lh-3' }),
        item('lh-3'),
      ],
    }),
    ['/housing/lh-3'],
  );
});

test('a linked notice appears once, even after a later correction replaced it', () => {
  const linked = snapshot(sale({ kind: '공공분양', catalogSlugs: ['lh-1'] }));
  assert.deepEqual(hrefs({ snapshot: linked, catalog: [item('lh-1')] }), ['/housing/sales/1']);
  assert.deepEqual(
    hrefs({ snapshot: linked, catalog: [item('lh-1', { duplicateOf: 'lh-2' }), item('lh-2')] }),
    ['/housing/sales/1'],
  );
});

test('a correction published after the snapshot does not repeat a linked notice', () => {
  const linked = snapshot(sale({ kind: '공공분양', catalogSlugs: ['lh-1'] }));
  const catalog = [
    item('lh-1'),
    item('lh-2', { title: '[정정공고]안산신길2 B-1블록 공공분양주택' }),
    item('lh-3', { title: '[정정공고][정정공고]안산신길2 B-1블록 공공분양주택' }),
  ];
  assert.deepEqual(hrefs({ snapshot: linked, catalog }), ['/housing/sales/1']);
});

test('a twice-corrected catalog notice wins over its earlier corrections', () => {
  const title = '고양창릉 S-4블록 공공분양주택 입주자모집공고';
  const catalog = [
    item('lh-0000061134', { title }),
    item('lh-0000061144', { title: `[정정공고][정정공고]${title}` }),
    item('lh-0000061139', { title: `[정정공고]${title}` }),
  ];
  assert.deepEqual(hrefs({ catalog }), ['/housing/lh-0000061144']);
});

test('shows only the latest correction of a catalog notice', () => {
  const title = '선운지구다사로움 일반공급 잔여세대 (선착순) 입주자 모집공고';
  const catalog = [
    item('lh-1', { title }),
    item('lh-2', { title: `[정정공고]${title}` }),
    item('lh-3', { title: `[정정공고]${title}` }),
    item('lh-4', { title, announceDate: '2026-12-02' }),
  ];
  assert.deepEqual(hrefs({ catalog }), ['/housing/lh-3', '/housing/lh-4']);
});

test('writes the year of a closing date in another year and skips unknown dates', () => {
  const schedule = (fields) => list({ catalog: [item('lh-1', fields)] })[0].schedule;
  assert.deepEqual(schedule({ endsOn: '2027-10-31' }), ['접수 12.10 ~ 2027.10.31']);
  assert.deepEqual(schedule({ startsOn: null }), ['12.20 마감']);
  assert.deepEqual(schedule({ endsOn: null }), ['12.10 접수 시작']);
  assert.deepEqual(schedule({ startsOn: null, endsOn: null }), []);
});

test('keeps closed sales for 60 days', () => {
  const closed = (endsOn) => ({
    snapshot: snapshot(sale({ application: { startsOn: '2026-10-01', endsOn } })),
    catalog: [item('lh-1', { startsOn: '2026-10-01', endsOn })],
  });
  assert.equal(hrefs(closed('2026-10-14')).length, 2);
  assert.equal(hrefs(closed('2026-10-13')).length, 0);
});

test('keeps closed sales without a time limit when closedDays is null', () => {
  const closed = {
    snapshot: snapshot(sale({ application: { startsOn: '2026-07-01', endsOn: '2026-07-05' } })),
    catalog: [item('lh-1', { startsOn: '2026-07-01', endsOn: '2026-07-05' })],
  };
  assert.equal(hrefs(closed).length, 0);
  assert.equal(hrefs({ ...closed, closedDays: null }).length, 2);
});

test('marks the regions of the household', () => {
  const household = {
    desired_regions: ['경상북도'],
    applicant_residence_province: '경기도',
    partner_residence_province: null,
  };
  assert.deepEqual(
    list({ snapshot: snapshot(sale()), catalog: [item('lh-1')], household }).map((x) => x.marks),
    [['희망 지역'], ['거주 지역 공고']],
  );
});

test('marks recent announcements as new until they close', () => {
  const isNew = (fields) => list({ snapshot: snapshot(sale(fields)) })[0].isNew;
  assert.equal(isNew({ announceDate: '2026-12-10' }), true);
  assert.equal(isNew({ announceDate: '2026-12-06' }), false);
  assert.equal(
    isNew({
      announceDate: '2026-12-10',
      application: { startsOn: '2026-12-11', endsOn: '2026-12-12' },
    }),
    false,
  );
  assert.equal(list({ catalog: [item('lh-1')] })[0].isNew, false);
  assert.equal(list({ catalog: [item('lh-1', { announceDate: '2026-12-09' })] })[0].isNew, true);
});

test('carries the day applications open', () => {
  const [applyhome] = list({ snapshot: snapshot(sale()) });
  assert.equal(applyhome.opensOn, '2026-12-10');
  const [catalog] = list({ catalog: [item('lh-1')] });
  assert.equal(catalog.opensOn, '2026-12-10');
  const [undated] = list({ catalog: [item('lh-2', { startsOn: null })] });
  assert.equal(undated.opensOn, null);
});

test('a linked notice with an organized detail changes only its address', () => {
  const linked = snapshot(sale({ kind: '공공분양', catalogSlugs: ['lh-1'] }));
  const catalog = [item('lh-1', { pdfUrl: 'https://example.test/a.pdf', pdfHash: 'a'.repeat(64) })];
  const briefs = [{ notice_slug: 'lh-1', document_version: housingDocumentVersion(catalog[0]) }];
  const [before] = list({ snapshot: linked, catalog });
  assert.deepEqual(list({ snapshot: linked, catalog, briefs }), [
    { ...before, href: '/housing/lh-1' },
  ]);
});

test('a closed sale with competition data keeps its Applyhome address, by the clock of its status', () => {
  const notice = item('lh-1', { pdfUrl: 'https://example.test/a.pdf', pdfHash: 'a'.repeat(64) });
  const at = (time) => {
    const [row] = list({
      snapshot: snapshot(sale({ catalogSlugs: ['lh-1'], competition: { general: [] } })),
      catalog: [notice],
      briefs: [{ notice_slug: 'lh-1', document_version: housingDocumentVersion(notice) }],
      now: Date.parse(`${time}+09:00`),
    });
    return [row.status, row.href];
  };
  assert.deepEqual(at('2026-12-13T23:59:59'), ['접수 중', '/housing/lh-1']);
  assert.deepEqual(at('2026-12-14T00:00:00'), ['마감', '/housing/sales/1']);
});

test('a sale with an organized detail shows the price and the next opening of that detail', () => {
  const notice = item('lh-1', { pdfUrl: 'https://example.test/a.pdf', pdfHash: 'a'.repeat(64) });
  const track = (name, opensAt, closesAt) => ({ name, opensAt, closesAt });
  const row = {
    notice_slug: 'lh-1',
    document_version: housingDocumentVersion(notice),
    min_sale_price_krw: 467_620_000,
    tracks: [
      track('사전청약 당첨자', '2026-12-10T10:00', '2026-12-11T17:00'),
      track('특별공급', '2026-12-13T10:00', '2026-12-13T17:00'),
    ],
  };
  const at = (time, fields) => {
    const [found] = list({
      snapshot: snapshot(sale({ catalogSlugs: ['lh-1'] })),
      catalog: [notice],
      briefs: [{ ...row, ...fields }],
      now: Date.parse(`${time}+09:00`),
    });
    return [found.status, found.nextOpening, found.minPriceManwon];
  };
  assert.deepEqual(at('2026-12-12T12:00:00'), ['접수 중', '다음 접수 12.13(일)', 46762]);
  assert.deepEqual(at('2026-12-13T12:00:00'), ['접수 중', undefined, 46762]);
  // 상세가 옛 원문이면 청약홈 값 그대로다
  const [, next, price] = at('2026-12-12T12:00:00', { document_version: 'old' });
  assert.equal(next, undefined);
  assert.notEqual(price, 46762);
});

test('the schedule follows the tracks when the notice states both supplies', () => {
  const notice = item('lh-1', { pdfUrl: 'https://example.test/a.pdf', pdfHash: 'a'.repeat(64) });
  const schedule = (tracks) =>
    list({
      snapshot: snapshot(sale({ catalogSlugs: ['lh-1'] })),
      catalog: [notice],
      briefs: [{ notice_slug: 'lh-1', document_version: housingDocumentVersion(notice), tracks }],
    })[0].schedule;
  const special = { name: '신혼부부 특별공급', opensAt: '2027-01-04T10:00', closesAt: null };
  const general = { name: '일반공급', opensAt: '2027-01-05T10:00', closesAt: null };
  const early = { name: '사전청약 당첨자', opensAt: '2026-12-21T10:00', closesAt: null };
  assert.deepEqual(schedule([early, general, special]).slice(0, 2), [
    '특별공급 01.04',
    '일반공급 01.05',
  ]);
  const applyhome = schedule(null);
  assert.deepEqual(schedule([special]), applyhome);
  assert.deepEqual(schedule([special, { ...general, opensAt: null }]), applyhome);
});

test('a private sale collected from Applyhome is listed once, and stays private without the snapshot', () => {
  const catalog = [item('sale-2026000652', { supplyType: '민영', endsOn: '2026-12-20' })];
  const sales = snapshot(sale({ id: '2026000652', kind: '민영', catalogSlugs: [] }));
  assert.deepEqual(
    list({ snapshot: sales, catalog }).map(({ source, kind }) => [source, kind]),
    [[{ applyhomeId: '2026000652' }, '민영']],
  );
  assert.deepEqual(
    list({ snapshot: null, catalog }).map(({ kind }) => kind),
    ['민영'],
  );
});
