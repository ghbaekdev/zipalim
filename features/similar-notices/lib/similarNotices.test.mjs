import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { similarNotices } from './similarNotices.ts';

const now = Date.parse('2026-12-24T12:00:00+09:00');
const notice = (slug, fields = {}) => ({
  slug,
  kind: '임대',
  title: slug,
  supplier: 'SH',
  supplyType: '행복주택',
  noticeStatus: '',
  regions: ['서울특별시 중랑구'],
  announceDate: '2026-12-20',
  startsOn: '2026-12-23',
  endsOn: '2026-12-30',
  officialUrl: null,
  pdfStatus: 'parsed',
  pdfUrl: `https://example.com/${slug}.pdf`,
  pdfHash: slug.padEnd(64, '0'),
  ...fields,
});
const facts = (fields = {}) => ({
  tenure: '월세',
  regions: [{ sido: '서울특별시', sigungu: '중랑구' }],
  targetGroups: ['신혼부부'],
  application: { opensAt: null, closesAt: null, methods: [] },
  homelessRequired: false,
  subscriptionAccount: { required: false, minPayments: null },
  income: [],
  assets: [],
  ageRange: null,
  marriage: null,
  residency: null,
  costs: {
    depositMinKrw: 20_250_000,
    depositMaxKrw: 30_000_000,
    monthlyRentMinKrw: 264_000,
    monthlyRentMaxKrw: 264_000,
    salePriceMinKrw: null,
    salePriceMaxKrw: null,
  },
  ...fields,
});
const row = (item, fields) => ({
  notice_slug: item.slug,
  document_version: housingDocumentVersion(item),
  organized_at: '2026-12-21',
  facts: facts(fields),
});
const current = {
  slug: 'current',
  kind: '임대',
  regions: ['서울특별시|중랑구'],
  targets: ['신혼부부'],
};
const find = (catalog, details = [], input = {}) =>
  similarNotices({
    current,
    catalog,
    details,
    locations: [],
    profile: null,
    forCouple: true,
    now,
    ...input,
  });
const slugs = (...args) => find(...args).map(({ href }) => href.replace('/housing/', ''));

const busan = { regions: ['부산광역시 중구'] };
const busanFacts = { regions: [{ sido: '부산광역시', sigungu: '중구' }] };

test('sorts by target, then district, province, kind and the earlier deadline', () => {
  const target = notice('target-elsewhere', busan);
  const province = notice('target-province', { regions: ['서울특별시 강남구'] });
  const district = notice('target-district');
  const regionOnly = notice('district-only');
  const details = [
    row(target, busanFacts),
    row(province, { regions: [{ sido: '서울특별시', sigungu: '강남구' }] }),
    row(district),
  ];
  assert.deepEqual(slugs([regionOnly, target, province, district], details), [
    'target-district',
    'target-province',
    'target-elsewhere',
  ]);
  assert.deepEqual(
    slugs([
      notice('sale', { kind: '분양' }),
      notice('late'),
      notice('soon', { endsOn: '2026-12-26' }),
    ]),
    ['soon', 'late', 'sale'],
  );
});

test('returns at most three and an empty list when nothing fits', () => {
  assert.equal(find(['a', 'b', 'c', 'd'].map((slug) => notice(slug))).length, 3);
  assert.deepEqual(find([]), []);
});

test('unknown regions and targets are not a match', () => {
  const other = notice('other', busan);
  assert.deepEqual(slugs([other, notice('no-region', { regions: [] })]), []);
  assert.deepEqual(slugs([other], [row(other, { ...busanFacts, targetGroups: ['청년'] })]), []);
  const etc = { ...current, regions: [], targets: ['기타'] };
  assert.deepEqual(
    slugs([other], [row(other, { ...busanFacts, targetGroups: ['기타'] })], { current: etc }),
    [],
  );
  const nationwide = { ...current, regions: ['전국'], targets: [] };
  assert.deepEqual(slugs([notice('all', { regions: ['전국'] })], [], { current: nationwide }), []);
});

test('leaves out itself and notices that are closed, unsettled, duplicate or cancelled', () => {
  assert.deepEqual(
    slugs([
      notice('current'),
      notice('closed', { endsOn: '2026-12-23' }),
      notice('undated', { startsOn: null, endsOn: null }),
      notice('duplicate', { duplicateOf: 'upcoming' }),
      notice('cancelled', { pdfStatus: 'cancelled' }),
      notice('correcting', { pdfStatus: 'correction_pending' }),
      notice('upcoming', { startsOn: '2027-01-04', endsOn: '2027-01-06' }),
    ]),
    ['upcoming'],
  );
});

test('reads the application dates from the document when the catalog has none', () => {
  const undated = notice('sh', { startsOn: null, endsOn: null });
  const application = { opensAt: '2027-01-04T10:00', closesAt: '2027-01-06T17:00', methods: [] };
  const [item] = find([undated], [row(undated, { application })]);
  assert.equal(item.badge, 'D-11');
  // 정정으로 원문이 바뀌면 옛 상세를 쓰지 않는다.
  const stale = { ...row(undated, { application }), document_version: 'old' };
  assert.deepEqual(find([undated], [stale]), []);
});

test('drops what the saved conditions rule out but keeps what they cannot decide', () => {
  const owned = notice('homeless-only');
  const unknown = notice('unknown');
  const profile = {
    desired_regions: [],
    marriage_status: 'married',
    housing_conditions: { householdHomeOwnership: 'owned' },
  };
  assert.deepEqual(slugs([owned, unknown], [row(owned, { homelessRequired: true })], { profile }), [
    'unknown',
  ]);
});

test('leaves out singles-only notices for a couple only', () => {
  const single = notice('single');
  const details = [
    row(single, { marriage: { maxYears: null, includesEngaged: null, unmarriedRequired: true } }),
  ];
  assert.deepEqual(slugs([single], details), []);
  assert.deepEqual(slugs([single], details, { forCouple: false }), ['single']);
});

test('tells a notice that opens later from one that is open now', () => {
  const upcoming = notice('later', { startsOn: '2027-01-04', endsOn: '2027-01-06' });
  const items = find([notice('open'), upcoming]);
  assert.deepEqual(
    items.map(({ status, badge }) => [status, badge]),
    [
      ['접수 중', 'D-6'],
      ['접수 예정', 'D-11'],
    ],
  );
});

test('describes a notice with only the amounts it knows', () => {
  const known = notice('known', { regions: ['서울특별시 중랑구', '서울특별시 강남구'] });
  const [item] = find([known], [row(known)]);
  assert.deepEqual(item, {
    href: '/housing/known',
    title: 'known',
    meta: 'SH · 서울특별시 중랑구',
    price: '보증금 2,025만원부터 · 월 26만 4,000원',
    status: '접수 중',
    // 공고문에 마감일이 없다.
    badge: null,
  });
  const price = (fields) => find([known], [row(known, fields)])[0].price;
  const costs = facts().costs;
  assert.equal(
    price({ tenure: '전세', costs: { ...costs, monthlyRentMinKrw: 0, monthlyRentMaxKrw: 0 } }),
    '전세 2,025만원부터',
  );
  assert.equal(price({ costs: { ...costs, depositMinKrw: null } }), '월 26만 4,000원');
  assert.equal(
    price({ tenure: '분양', costs: { ...costs, salePriceMinKrw: 550_000_000 } }),
    '분양가 5억 5,000만원부터',
  );
  assert.equal(find([known])[0].price, null);
});

test('takes the price from the homes before the notice-wide costs', () => {
  const item = notice('sale-1539', { kind: '분양' });
  const costs = {
    ...facts().costs,
    depositMinKrw: null,
    monthlyRentMinKrw: null,
    // 마이너스옵션을 골랐을 때의 금액
    salePriceMinKrw: 434_758_000,
    salePriceMaxKrw: 725_159_000,
  };
  const home = (fields) => ({
    supplyType: '일반',
    houseType: '84A',
    exclusiveAreaM2: 84,
    count: 1,
    depositKrw: null,
    monthlyRentKrw: null,
    salePriceKrw: null,
    ...fields,
  });
  const priceOf = (units, fields = { tenure: '분양', costs }, version = {}) => {
    const { notice_slug, document_version } = row(item);
    const places = [{ name: '당수', address: '경기도 수원시 권선구 당수동 1', units }];
    const locations = [{ notice_slug, document_version, locations: places, ...version }];
    return find([item], [row(item, fields)], { locations })[0].price;
  };
  const priced = [467_777_000, 467_620_000, 643_929_000].map((salePriceKrw) =>
    home({ salePriceKrw }),
  );
  assert.equal(priceOf(priced), '분양가 4억 6,762만원부터');
  // sale-1536: 집은 있는데 금액을 모르면 마이너스옵션 금액일 수 있는 costs를 쓰지 않는다.
  assert.equal(priceOf([home()]), null);
  assert.equal(priceOf([]), '분양가 4억 3,475만 8,000원부터');
  // sh-312005: 집에는 토지임대료만 있다.
  assert.equal(priceOf([home({ monthlyRentKrw: 426_000 })]), '분양가 4억 3,475만 8,000원부터');

  const rental = [
    home({ depositKrw: 30_000_000, monthlyRentKrw: 200_000 }),
    home({ depositKrw: 10_000_000, monthlyRentKrw: 300_000 }),
  ];
  assert.equal(priceOf(rental, {}), '보증금 1,000만원부터 · 월 20만원부터');
  assert.equal(
    priceOf([home({ depositKrw: 10_000_000, monthlyRentKrw: 0 })], {}),
    '보증금 1,000만원',
  );
  assert.equal(priceOf([home()], {}), '보증금 2,025만원부터 · 월 26만 4,000원');
  // 원문이 바뀌기 전의 집은 쓰지 않는다.
  assert.equal(
    priceOf(rental, {}, { document_version: 'old' }),
    '보증금 2,025만원부터 · 월 26만 4,000원',
  );
});

test('does not count down to a deadline the document does not have', () => {
  // sale-1443: 카탈로그의 마감일은 목록 게시 기한이고, 공고문은 선착순이라 마감일이 없다.
  const rolling = notice('sale-1443', {
    kind: '분양',
    startsOn: '2026-07-08',
    endsOn: '2027-12-31',
  });
  const application = { opensAt: '2026-07-08', closesAt: null, methods: [] };
  const shown = (item, details) => {
    const [{ status, badge }] = find([item], details);
    return [status, badge];
  };
  const details = [row(rolling, { application })];
  assert.deepEqual(shown(rolling, details), ['접수 중', null]);
  // 접수 전이면 시작일까지는 센다.
  const upcoming = { ...rolling, startsOn: '2027-01-07' };
  assert.deepEqual(
    shown(upcoming, [row(upcoming, { application: { ...application, opensAt: '2027-01-07' } })]),
    ['접수 예정', 'D-14'],
  );
  // 지금 원문을 정리한 것이 없으면 카탈로그의 마감일을 쓴다.
  assert.deepEqual(shown(rolling, []), ['접수 중', 'D-372']);
  assert.deepEqual(shown(rolling, [{ ...details[0], document_version: 'old' }]), [
    '접수 중',
    'D-372',
  ]);
});

test('leaves the price out when each supply type has its own', () => {
  // sh-315316: 가장 낮은 금액은 청년의 것이고 신혼부부는 1억 143만원부터다.
  const item = notice('sh-315316');
  const home = (supplyType, depositKrw, monthlyRentKrw) => ({
    supplyType,
    houseType: '29',
    exclusiveAreaM2: 29,
    count: 1,
    depositKrw,
    monthlyRentKrw,
    salePriceKrw: null,
  });
  const priceOf = (units, targetGroups) => {
    const { notice_slug, document_version } = row(item);
    const places = [{ name: '강일', address: '서울특별시 강동구 강일동 1', units }];
    const locations = [{ notice_slug, document_version, locations: places }];
    return find([item], [row(item, { targetGroups })], { locations })[0].price;
  };
  const split = [home('청년', 28_560_000, 119_000), home('신혼부부', 101_430_000, 414_000)];
  assert.equal(priceOf(split, ['청년', '신혼부부']), null);
  const same = split.map((unit) => ({ ...unit, supplyType: '일반' }));
  assert.equal(priceOf(same, ['청년', '신혼부부']), '보증금 2,856만원부터 · 월 11만 9,000원부터');
  // rent-21693: '대학생·청년'은 계층이 둘이라 집 찾기는 유형을 나누지 않지만, 가장 낮은 금액은 청년의 것이다.
  const combined = [
    home('대학생·청년(소득없음)', 33_651_000, 126_190),
    home('청년(소득있음)', 35_630_000, 133_610),
    home('주거급여수급자', 37_610_000, 141_030),
    home('고령자', 75_220_000, 282_080),
    home('신혼부부', 84_000_000, 315_000),
  ];
  assert.equal(priceOf(combined, ['대학생', '청년', '신혼부부', '고령자']), null);
});
