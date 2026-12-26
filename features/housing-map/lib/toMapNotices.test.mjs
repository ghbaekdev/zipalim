import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { toMapNotices } from './toMapNotices.ts';

const now = Date.parse('2026-12-13T12:00:00+09:00');

const rental = {
  slug: 'sh-1',
  kind: '임대',
  title: '2026년 2차 청년안심주택 입주자 모집공고',
  supplier: 'SH',
  supplyType: '청년안심주택',
  noticeStatus: '',
  regions: ['서울특별시 서초구'],
  announceDate: '2026-12-05',
  startsOn: '2026-12-16',
  endsOn: '2026-12-24',
  officialUrl: null,
  pdfStatus: 'parsed',
  pdfUrl: 'https://www.i-sh.co.kr/a.pdf',
  pdfHash: 'a'.repeat(64),
};
const catalogSale = {
  ...rental,
  slug: 'lh-1',
  kind: '분양',
  title: '안산신길2 B-1블록 공공분양주택',
  supplier: 'LH',
  supplyType: '분양주택',
  regions: ['경기도 안산시'],
  startsOn: '2026-12-10',
  endsOn: '2026-12-20',
  pdfUrl: 'https://apply.lh.or.kr/b.pdf',
  pdfHash: 'b'.repeat(64),
};
const applyhome = {
  id: '1',
  title: '트리븐 가흥',
  kind: '민영',
  region: '경상북도|영주시',
  location: '경북 영주시 가흥동',
  address: '경상북도 영주시 가흥동 1490',
  totalUnits: 765,
  announceDate: '2026-11-20',
  application: { startsOn: '2026-12-10', endsOn: '2026-12-15' },
  special: null,
  firstRank: [],
  secondRank: [],
  winnersOn: null,
  contract: null,
  moveInMonth: null,
  houseTypes: [
    {
      name: '084.9543A',
      supplyAreaM2: 112.3,
      topPriceManwon: 60000,
      generalUnits: 100,
      specialUnits: 20,
      newlywedUnits: 10,
      newbornUnits: 5,
    },
    {
      name: '타입B',
      supplyAreaM2: null,
      topPriceManwon: null,
      generalUnits: 3,
      specialUnits: 0,
      newlywedUnits: 0,
      newbornUnits: 0,
    },
  ],
  competition: null,
  developer: '가흥개발',
  builder: null,
  phone: null,
  regulations: [],
  url: '',
  catalogSlugs: [],
};

const 브릭스 = {
  name: '브릭스 방배',
  address: '서울특별시  서초구 방배동 1955 ',
  units: [
    {
      supplyType: '청년 특별공급',
      houseType: '20A',
      exclusiveAreaM2: 20.1,
      count: 9,
      depositKrw: 50000000,
      monthlyRentKrw: 300000,
      salePriceKrw: null,
    },
  ],
  source: { documentHash: 'a'.repeat(64), page: 4 },
};
const 이수 = {
  name: '이수역 리가',
  address: '서울특별시 동작구 사당동 100',
  units: [],
  source: { documentHash: 'a'.repeat(64) },
};

const row = (notice, schema, locations) => ({
  notice_slug: notice.slug,
  document_version: housingDocumentVersion(notice),
  schema_version: schema,
  locations,
});
const found = (address) => ({
  address,
  status: 'found',
  precision: 'exact',
  lat: 37.48,
  lng: 126.98,
  stationName: '총신대입구(이수)역 4호선',
  stationDistanceM: 310,
  attempts: 1,
  updatedAt: '',
});
const approx = (address) => ({ ...found(address), precision: 'approximate' });
const notFound = (address) => ({
  ...found(address),
  status: 'not_found',
  precision: null,
  lat: null,
  lng: null,
  stationName: null,
  stationDistanceM: null,
});

const facts = (fields) => ({
  tenure: '월세',
  regions: [{ sido: '서울특별시', sigungu: '서초구' }],
  targetGroups: ['일반'],
  application: { opensAt: null, closesAt: null, methods: [] },
  recruitUnits: 13,
  homelessRequired: false,
  subscriptionAccount: { required: false, minPayments: null },
  income: [
    {
      label: '일반',
      percent: 100,
      basis: '도시근로자 월평균소득',
      monthlyLimitKrwByHouseholdSize: { 2: 5000000 },
      source: { documentHash: '' },
    },
  ],
  assets: [
    { label: '일반', totalAssetsKrw: 300000000, carKrw: 40000000, source: { documentHash: '' } },
  ],
  ageRange: null,
  marriage: null,
  residency: null,
  costs: {},
  exclusiveAreaM2: { min: null, max: null },
  ...fields,
});
const factsRow = (notice, value) => ({
  notice_slug: notice.slug,
  document_version: housingDocumentVersion(notice),
  schema_version: 2,
  facts: value,
  organized_at: '',
});
const household = (fields) => ({
  desired_regions: ['서울특별시'],
  applicant_residence_province: null,
  applicant_residence_district: null,
  applicant_residence_since: null,
  partner_residence_province: null,
  partner_residence_district: null,
  partner_residence_since: null,
  marriage_status: 'married',
  marriage_registered_on: '2025-01-01',
  household_size: 2,
  housing_conditions: {
    assessedHouseholdIncomeKrw: 3000000,
    totalAssetsKrw: 100000000,
    hasVehicle: false,
  },
  ...fields,
});

const input = ({ rentals = [], catalog = [], sales = [], ...fields }) => ({
  catalog: [...rentals, ...catalog],
  facts: [],
  locations: [],
  snapshot: sales.length ? { fetchedAt: '', notices: sales } : null,
  geocoded: [],
  household: null,
  savedSlugs: [],
  now,
  ...fields,
});
const placed = (fields) =>
  input({
    rentals: [rental],
    locations: [row(rental, 2, [브릭스])],
    geocoded: [found('서울특별시 서초구 방배동 1955')],
    ...fields,
  });

test('rental with current-schema locations becomes a map notice', () => {
  const [n] = toMapNotices(placed({}));
  assert.equal(n.key, rental.slug);
  assert.equal(n.href, `/housing/${rental.slug}`);
  assert.equal(n.kind, '임대');
  assert.equal(n.title, rental.title);
  assert.equal(n.supplier, 'SH');
  assert.equal(n.status, '접수 예정');
  assert.equal(n.opensOn, '2026-12-16');
  assert.equal(n.closesOn, '2026-12-24');
  assert.deepEqual(n.regions, ['서울특별시|서초구']);
  assert.deepEqual(n.places[0].position, { lat: 37.48, lng: 126.98 });
  assert.equal(n.places[0].approximate, false);
  assert.equal(n.places[0].station.name, '총신대입구(이수)역 4호선');
  assert.equal(n.places[0].station.distanceM, 310);
  assert.equal(n.places[0].units[0].depositKrw, 50000000);
  assert.equal(n.places[0].units[0].supplyAreaM2, null);
  assert.equal(n.places[0].sourcePage, 4);
});

test('rental recruit units come from the current facts', () => {
  const [n] = toMapNotices(placed({ facts: [factsRow(rental, facts())] }));
  assert.equal(n.recruitUnits, 13);
  assert.equal(toMapNotices(placed({}))[0].recruitUnits, null);
});

test('old-schema or missing locations keep a rental off the map', () => {
  const geocoded = [found('서울특별시 서초구 방배동 1955')];
  assert.deepEqual(
    toMapNotices(input({ rentals: [rental], locations: [row(rental, 1, [브릭스])], geocoded })),
    [],
  );
  assert.deepEqual(toMapNotices(input({ rentals: [rental], geocoded })), []);
  assert.deepEqual(
    toMapNotices(input({ rentals: [rental], locations: [row(rental, 2, null)], geocoded })),
    [],
  );
  const stale = { ...row(rental, 2, [브릭스]), document_version: 'old' };
  assert.deepEqual(toMapNotices(input({ rentals: [rental], locations: [stale], geocoded })), []);
});

test('toMapNotices drops notices with no positioned place', () => {
  assert.deepEqual(
    toMapNotices(input({ rentals: [rental], locations: [row(rental, 2, [브릭스])], geocoded: [] })),
    [],
  );
  assert.deepEqual(
    toMapNotices(placed({ geocoded: [notFound('서울특별시 서초구 방배동 1955')] })),
    [],
  );
  const two = toMapNotices(
    input({
      rentals: [rental],
      locations: [row(rental, 2, [브릭스, 이수])],
      geocoded: [found(브릭스.address)],
    }),
  );
  assert.equal(two[0].places[1].position, null);
  assert.equal(two[0].places[1].station, null);
  assert.equal(two[0].places[1].sourcePage, null);
});

test('approximate place has no station', () => {
  const [n] = toMapNotices(input({ sales: [applyhome], geocoded: [approx(applyhome.address)] }));
  assert.equal(n.places[0].approximate, true);
  assert.equal(n.places[0].station, null);
});

test('applyhome sale uses its address and house types', () => {
  const [n] = toMapNotices(input({ sales: [applyhome], geocoded: [found(applyhome.address)] }));
  assert.equal(n.key, 'applyhome-1');
  assert.equal(n.href, '/housing/sales/1');
  assert.equal(n.kind, '분양');
  assert.equal(n.status, '접수 중');
  assert.equal(n.opensOn, '2026-12-10');
  assert.equal(n.closesOn, '2026-12-15');
  assert.equal(n.recruitUnits, 765);
  assert.equal(n.places[0].address, applyhome.address);
  assert.equal(n.places[0].sourcePage, null);
  assert.deepEqual(n.places[0].units[0], {
    supplyType: '전체',
    houseType: '084.9543A',
    exclusiveAreaM2: 84.9543,
    supplyAreaM2: 112.3,
    count: 120,
    depositKrw: null,
    monthlyRentKrw: null,
    salePriceKrw: 600000000,
  });
  assert.equal(n.places[0].units[1].exclusiveAreaM2, null);
  assert.equal(n.places[0].units[1].salePriceKrw, null);
});

test('catalog sale uses its location rows', () => {
  const [n] = toMapNotices(
    input({
      catalog: [catalogSale],
      locations: [row(catalogSale, 2, [브릭스])],
      geocoded: [found(브릭스.address)],
    }),
  );
  assert.equal(n.key, 'lh-1');
  assert.equal(n.href, '/housing/lh-1');
  assert.equal(n.kind, '분양');
  assert.equal(n.supplier, 'LH');
  assert.equal(n.status, '접수 중');
  assert.equal(n.places[0].name, '브릭스 방배');
  assert.deepEqual(
    toMapNotices(
      input({
        catalog: [catalogSale],
        locations: [row(catalogSale, 1, [브릭스])],
        geocoded: [found(브릭스.address)],
      }),
    ),
    [],
  );
});

test('closed notices stay on the map as 접수 종료, however long ago they closed', () => {
  const closedRental = { ...rental, startsOn: '2026-09-20', endsOn: '2026-10-01' };
  // 수집 범위(120일)보다 오래돼 이어 붙여 둔 청약홈 공고
  const closedSale = {
    ...applyhome,
    announceDate: '2026-07-10',
    application: { startsOn: '2026-07-25', endsOn: '2026-08-01' },
  };
  const closedCatalogSale = {
    ...catalogSale,
    startsOn: '2026-08-01',
    endsOn: '2026-08-05',
  };
  const notices = toMapNotices(
    input({
      rentals: [closedRental],
      catalog: [closedCatalogSale],
      sales: [closedSale],
      locations: [row(closedRental, 2, [브릭스]), row(closedCatalogSale, 2, [이수])],
      geocoded: [found(브릭스.address), found(이수.address), found(applyhome.address)],
    }),
  );
  assert.deepEqual(notices.map(({ key, status, closesOn }) => [key, status, closesOn]).toSorted(), [
    ['applyhome-1', '접수 종료', '2026-08-01'],
    ['lh-1', '접수 종료', '2026-08-05'],
    ['sh-1', '접수 종료', '2026-10-01'],
  ]);
});

test('closed rentals that are duplicated or cancelled stay off the map', () => {
  const closed = { ...rental, startsOn: '2026-09-20', endsOn: '2026-10-01' };
  const geocoded = [found(브릭스.address)];
  for (const fields of [{ duplicateOf: 'sh-0' }, { pdfStatus: 'cancelled' }]) {
    const notice = { ...closed, ...fields };
    assert.deepEqual(
      toMapNotices(input({ rentals: [notice], locations: [row(notice, 2, [브릭스])], geocoded })),
      [],
      JSON.stringify(fields),
    );
  }
});

test('conditions: rental by assessment, sale by region marks', () => {
  const rentalWith = (profile) =>
    toMapNotices(placed({ facts: [factsRow(rental, facts())], household: profile }))[0];
  const eligible = rentalWith(household());
  assert.equal(eligible.regionLabel, null);
  assert.equal(eligible.matchesConditions, true);

  const unknown = toMapNotices(placed({ household: household() }))[0];
  assert.equal(unknown.regionLabel, null);
  assert.equal(unknown.matchesConditions, true);

  const ineligible = rentalWith(household({ desired_regions: ['부산광역시'] }));
  assert.equal(ineligible.regionLabel, null);
  assert.equal(ineligible.matchesConditions, false);

  const sale = (profile) =>
    toMapNotices(
      input({ sales: [applyhome], geocoded: [found(applyhome.address)], household: profile }),
    )[0];
  const desired = sale(household({ desired_regions: ['경상북도'] }));
  assert.equal(desired.regionLabel, '희망 지역 공고');
  assert.equal(desired.matchesConditions, true);
  const elsewhere = sale(household());
  assert.equal(elsewhere.regionLabel, null);
  assert.equal(elsewhere.matchesConditions, false);

  for (const n of [rentalWith(null), sale(null)]) {
    assert.equal(n.regionLabel, null);
    assert.equal(n.matchesConditions, false);
  }
});

test('임대의 저장 여부는 savedSlugs를 따른다', () => {
  const [saved] = toMapNotices(placed({ savedSlugs: [rental.slug] }));
  assert.equal(saved.savable, true);
  assert.equal(saved.saved, true);
  assert.equal(toMapNotices(placed({}))[0].saved, false);
});

const saleOf = (fields) => toMapNotices(input({ geocoded: [found(applyhome.address)], ...fields }));

test('청약홈 분양은 저장할 수 있고 청약홈 키로 저장 여부를 안다', () => {
  const [notice] = saleOf({ sales: [applyhome], savedSlugs: ['applyhome-1'] });
  assert.equal(notice.key, 'applyhome-1');
  assert.equal(notice.savable, true);
  assert.equal(notice.saved, true);
});

test('묶인 카탈로그 slug로 저장한 청약홈 분양도 저장된 것으로 본다', () => {
  const linked = { ...applyhome, catalogSlugs: [catalogSale.slug] };
  const [notice] = saleOf({
    catalog: [catalogSale],
    sales: [linked],
    savedSlugs: [catalogSale.slug],
  });
  assert.equal(notice.key, 'applyhome-1');
  assert.equal(notice.savable, true);
  assert.equal(notice.saved, true);
});

test('청약홈에 없는 카탈로그 분양은 자기 slug로 저장 여부를 안다', () => {
  const [notice] = toMapNotices(
    input({
      catalog: [catalogSale],
      locations: [row(catalogSale, 2, [브릭스])],
      geocoded: [found(브릭스.address)],
      savedSlugs: [catalogSale.slug],
    }),
  );
  assert.equal(notice.key, 'lh-1');
  assert.equal(notice.savable, true);
  assert.equal(notice.saved, true);
});

test('저장하지 않은 분양은 saved가 false다', () => {
  const [notice] = saleOf({ sales: [applyhome], savedSlugs: [rental.slug, '1'] });
  assert.equal(notice.savable, true);
  assert.equal(notice.saved, false);
  const [catalogNotice] = toMapNotices(
    input({
      catalog: [catalogSale],
      locations: [row(catalogSale, 2, [브릭스])],
      geocoded: [found(브릭스.address)],
    }),
  );
  assert.equal(catalogNotice.saved, false);
});

test('a rental takes its tenure from the details, a sale is 분양', () => {
  const tenureOf = (tenure) =>
    toMapNotices(placed({ facts: [factsRow(rental, facts({ tenure }))] }))[0].tenure;
  assert.equal(tenureOf('전세'), '전세');
  assert.equal(tenureOf('월세'), '월세');
  // 비워 둔 월세는 그대로 비워 둔다.
  const empty = { ...브릭스, units: [{ ...브릭스.units[0], monthlyRentKrw: null }] };
  const [n] = toMapNotices(
    placed({
      locations: [row(rental, 2, [empty])],
      facts: [factsRow(rental, facts({ tenure: '전세' }))],
    }),
  );
  assert.equal(n.places[0].units[0].monthlyRentKrw, null);
  const sale = toMapNotices(
    input({ catalog: [], sales: [applyhome], geocoded: [found(applyhome.address)] }),
  );
  assert.equal(sale[0].tenure, '분양');
});

test('a catalog sale linked to an Applyhome notice is shown once, as the Applyhome notice', () => {
  const linked = { ...applyhome, catalogSlugs: [catalogSale.slug] };
  const notices = toMapNotices(
    input({
      catalog: [catalogSale],
      sales: [linked],
      locations: [row(catalogSale, 2, [브릭스])],
      geocoded: [found(브릭스.address), found(applyhome.address)],
    }),
  );
  assert.deepEqual(
    notices.map((n) => n.key),
    ['applyhome-1'],
  );
});

const priced = {
  ...브릭스,
  units: [467_620_000, 600_000_000].map((salePriceKrw) => ({ ...브릭스.units[0], salePriceKrw })),
};
const pricedSale = (salePriceMaxKrw, fields) =>
  toMapNotices(
    input({
      catalog: [catalogSale],
      locations: [row(catalogSale, 2, [priced, 이수])],
      facts: [factsRow(catalogSale, facts({ costs: { salePriceMaxKrw } }))],
      geocoded: [found(브릭스.address)],
      ...fields,
    }),
  )[0];

test('a catalog sale whose top price is above every stored price lists only the lowest', () => {
  assert.equal(pricedSale(725_160_000).listsLowestOnly, true);
  assert.equal(pricedSale(600_000_000).listsLowestOnly, false);
  assert.equal(pricedSale(null).listsLowestOnly, false);
  assert.equal(pricedSale(undefined).listsLowestOnly, false);
  // 정리 결과가 없거나 옛 원문 것이면 지금처럼 범위로 보여준다.
  assert.equal(pricedSale(725_160_000, { facts: [] }).listsLowestOnly, false);
  const stale = {
    ...factsRow(catalogSale, facts({ costs: { salePriceMaxKrw: 725_160_000 } })),
    document_version: 'old',
  };
  assert.equal(pricedSale(725_160_000, { facts: [stale] }).listsLowestOnly, false);
});

test('rentals and applyhome sales never list only the lowest price', () => {
  const [rentalNotice] = toMapNotices(
    placed({
      locations: [row(rental, 2, [priced])],
      facts: [factsRow(rental, facts({ costs: { salePriceMaxKrw: 725_160_000 } }))],
    }),
  );
  assert.equal(rentalNotice.listsLowestOnly, false);
  const [sale] = saleOf({ sales: [applyhome] });
  assert.equal(sale.listsLowestOnly, false);
});

test('a linked Applyhome notice opens its organized detail and keeps its key', () => {
  const fields = {
    rentals: [catalogSale],
    sales: [{ ...applyhome, catalogSlugs: [catalogSale.slug] }],
    savedSlugs: [catalogSale.slug],
  };
  const briefs = [
    { notice_slug: catalogSale.slug, document_version: housingDocumentVersion(catalogSale) },
  ];
  const [before] = saleOf(fields);
  assert.equal(before.href, '/housing/sales/1');
  assert.deepEqual(saleOf({ ...fields, briefs }), [{ ...before, href: '/housing/lh-1' }]);
});

const match = { tone: 'check', headline: '확인할 유형이 1개 있어요' };

test('a notice takes the match of the detail page it opens, unless it is closed', () => {
  const matches = new Map([[`/housing/${rental.slug}`, match]]);
  assert.deepEqual(toMapNotices(placed({ matches }))[0].match, match);
  assert.equal(toMapNotices(placed({}))[0].match, null);
  const closed = { ...rental, startsOn: '2026-09-20', endsOn: '2026-10-01' };
  const [n] = toMapNotices(
    placed({ rentals: [closed], locations: [row(closed, 2, [브릭스])], matches }),
  );
  assert.equal(n.status, '접수 종료');
  assert.equal(n.match, null);
});

test('a sale with a match drops the region label', () => {
  const options = {
    catalog: [catalogSale],
    locations: [row(catalogSale, 2, [브릭스])],
    geocoded: [found(브릭스.address)],
    household: household({ desired_regions: ['경기도'] }),
  };
  assert.equal(toMapNotices(input(options))[0].regionLabel, '희망 지역 공고');
  const [n] = toMapNotices(input({ ...options, matches: new Map([['/housing/lh-1', match]]) }));
  assert.deepEqual(n.match, match);
  assert.equal(n.regionLabel, null);
});

const twoTypes = {
  ...applyhome,
  catalogSlugs: [catalogSale.slug],
  houseTypes: [
    { ...applyhome.houseTypes[0], name: '084.9543A', topPriceManwon: 55_200 },
    { ...applyhome.houseTypes[0], name: '93.6377T', topPriceManwon: 53_200 },
  ],
};
const lowestOf = (units, salePriceMinKrw) =>
  toMapNotices(
    input({
      catalog: [catalogSale],
      sales: [twoTypes],
      locations: units ? [row(catalogSale, 2, [{ ...브릭스, units }])] : [],
      briefs: [
        {
          notice_slug: catalogSale.slug,
          document_version: housingDocumentVersion(catalogSale),
          min_sale_price_krw: salePriceMinKrw,
        },
      ],
      geocoded: [found(applyhome.address)],
    }),
  )[0].places[0].units.map(({ minSalePriceKrw }) => minSalePriceKrw);
const priceOf = (houseType, salePriceKrw) => ({ ...브릭스.units[0], houseType, salePriceKrw });

test('an Applyhome house type takes its lowest price from the organized detail', () => {
  assert.deepEqual(
    lowestOf(
      [priceOf('84A', 494_005_000), priceOf('84A-1', 482_005_000), priceOf('93T', 532_000_000)],
      482_005_000,
    ),
    [482_005_000, 532_000_000],
  );
});

test('a lowest price no house type explains goes to the type with the lowest top price', () => {
  assert.deepEqual(lowestOf(null, 482_000_000), [undefined, 482_000_000]);
  assert.deepEqual(lowestOf([priceOf('특이한 이름', 482_000_000)], 482_000_000), [
    undefined,
    482_000_000,
  ]);
  assert.deepEqual(lowestOf(null, null), [undefined, undefined]);
});
