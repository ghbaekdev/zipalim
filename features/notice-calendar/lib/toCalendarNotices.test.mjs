import assert from 'node:assert/strict';
import test from 'node:test';

import { housingDocumentVersion } from '../../../entities/housing-notices/lib/housingDocuments.ts';
import { toCalendarNotices } from './toCalendarNotices.ts';

const now = Date.parse('2026-12-15T12:00:00+09:00');

const rental = {
  slug: 'rent-1',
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
  id: '100',
  title: '트리븐 가흥',
  kind: '민영',
  region: '경상북도|영주시',
  location: '경북 영주시 가흥동',
  address: '경상북도 영주시 가흥동 1490',
  totalUnits: 765,
  announceDate: '2026-11-20',
  application: { startsOn: '2026-12-14', endsOn: '2026-12-16' },
  special: { startsOn: '2026-12-14', endsOn: '2026-12-14' },
  firstRank: [{ area: '해당지역', startsOn: '2026-12-15', endsOn: '2026-12-15' }],
  secondRank: [],
  winnersOn: '2026-12-23',
  contract: null,
  moveInMonth: null,
  houseTypes: [],
  competition: null,
  developer: '가흥개발',
  builder: null,
  phone: null,
  regulations: [],
  url: '',
  catalogSlugs: [],
};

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

const input = ({ catalog = [], sales = [], ...fields }) => ({
  catalog,
  facts: [],
  snapshot: sales.length ? { fetchedAt: '', notices: sales } : null,
  household: null,
  savedSlugs: [],
  mapHrefs: new Map(),
  now,
  ...fields,
});
const keys = (notices) => notices.map(({ key }) => key);

test('전국 임대를 올리고, 중복·취소와 정리하지 않고 끝난 지방 임대는 뺀다', () => {
  const past = { startsOn: '2026-11-01', endsOn: '2026-12-01' };
  const closed = { ...rental, slug: 'rent-closed', ...past };
  const busan = { ...rental, slug: 'busan', regions: ['부산광역시 해운대구'] };
  const busanClosed = { ...busan, slug: 'busan-closed', ...past };
  const busanOrganized = { ...busanClosed, slug: 'busan-organized' };
  const duplicate = { ...rental, slug: 'dup', duplicateOf: 'rent-1' };
  const cancelled = { ...rental, slug: 'cancelled', pdfStatus: 'cancelled' };
  const values = input({
    catalog: [rental, closed, busan, busanClosed, busanOrganized, duplicate, cancelled],
    facts: [factsRow(busanOrganized, facts())],
  });
  const shown = ['rent-1', 'rent-closed', 'busan', 'busan-organized'];
  assert.deepEqual(keys(toCalendarNotices(values)), shown);
  assert.equal(toCalendarNotices(values)[1].closesOn, '2026-12-01');
  assert.ok(keys(toCalendarNotices({ ...values, everyClosed: true })).includes('busan-closed'));
});

test('임대 날짜는 공고문에서 정리한 기간이 먼저다', () => {
  const [n] = toCalendarNotices(
    input({
      catalog: [{ ...rental, endsOn: '2026-12-18' }],
      facts: [
        factsRow(
          { ...rental, endsOn: '2026-12-18' },
          facts({
            application: { opensAt: '2026-12-17', closesAt: '2026-12-20T18:00', methods: [] },
          }),
        ),
      ],
    }),
  );
  assert.equal(n.opensOn, '2026-12-17');
  assert.equal(n.closesOn, '2026-12-20');
});

test('접수 시작일과 마감일이 둘 다 없으면 뺀다. 하나만 있으면 남긴다', () => {
  const none = { ...rental, slug: 'none', startsOn: null, endsOn: null };
  const onlyEnd = { ...rental, slug: 'only-end', startsOn: null };
  const onlyStart = { ...rental, slug: 'only-start', endsOn: null };
  const result = toCalendarNotices(input({ catalog: [none, onlyEnd, onlyStart] }));
  assert.deepEqual(keys(result), ['only-end', 'only-start']);
  assert.equal(result[0].opensOn, null);
  assert.equal(result[0].closesOn, '2026-12-24');
  assert.equal(result[1].opensOn, '2026-12-16');
  assert.equal(result[1].closesOn, null);
});

test('임대는 카탈로그의 supplyType과 지역을 쓴다', () => {
  const [n] = toCalendarNotices(input({ catalog: [rental] }));
  assert.equal(n.href, '/housing/rent-1');
  assert.equal(n.kind, '임대');
  assert.equal(n.title, rental.title);
  assert.equal(n.typeLabel, '청년안심주택');
  assert.deepEqual(n.regions, ['서울특별시|서초구']);
  assert.equal(n.location, '서울특별시 서초구');
});

test('임대 지역이 여러 곳이면 첫 지역과 나머지 개수만 쓴다', () => {
  const regions = ['경기도 수원시', '경기도 안산시', '경기도 시흥시'];
  const [n] = toCalendarNotices(input({ catalog: [{ ...rental, regions }] }));
  assert.equal(n.location, '경기도 수원시 외 2곳');
  assert.equal(n.regions.length, 3);
});

test('청약홈 분양은 applyhome 키, 접수 기간, 분양 유형을 갖는다', () => {
  const [n] = toCalendarNotices(input({ sales: [applyhome] }));
  assert.equal(n.key, 'applyhome-100');
  assert.equal(n.href, '/housing/sales/100');
  assert.equal(n.kind, '분양');
  assert.equal(n.title, '트리븐 가흥');
  assert.equal(n.typeLabel, '민영분양');
  assert.equal(n.location, '경북 영주시 가흥동');
  assert.deepEqual(n.regions, ['경상북도|영주시']);
  assert.equal(n.opensOn, '2026-12-14');
  assert.equal(n.closesOn, '2026-12-16');
});

test('청약홈과 묶인 카탈로그 분양은 청약홈 공고로만 나온다', () => {
  const linked = { ...catalogSale, regions: ['경상북도 영주시'], title: '트리븐 가흥' };
  const result = toCalendarNotices(
    input({ catalog: [linked], sales: [{ ...applyhome, catalogSlugs: ['lh-1'] }] }),
  );
  assert.deepEqual(keys(result), ['applyhome-100']);
});

test('청약홈에 없는 카탈로그 분양은 slug 키와 분양 종류를 갖고 단계는 없다', () => {
  const [n] = toCalendarNotices(input({ catalog: [catalogSale], savedSlugs: ['lh-1'] }));
  assert.equal(n.key, 'lh-1');
  assert.equal(n.href, '/housing/lh-1');
  assert.equal(n.kind, '분양');
  assert.equal(n.typeLabel, '공공분양');
  assert.equal(n.saved, true);
  assert.deepEqual(n.stages, []);
});

test('저장한 청약홈 분양만 단계를 갖는다', () => {
  const [saved] = toCalendarNotices(input({ sales: [applyhome], savedSlugs: ['applyhome-100'] }));
  assert.equal(saved.saved, true);
  assert.deepEqual(saved.stages, [
    { label: '특별공급', on: '2026-12-14' },
    { label: '1순위', on: '2026-12-15' },
    { label: '당첨자 발표', on: '2026-12-23' },
  ]);
  const [unsaved] = toCalendarNotices(input({ sales: [applyhome] }));
  assert.equal(unsaved.saved, false);
  assert.deepEqual(unsaved.stages, []);
  const [rent] = toCalendarNotices(input({ catalog: [rental], savedSlugs: ['rent-1'] }));
  assert.equal(rent.saved, true);
  assert.deepEqual(rent.stages, []);
});

test('청약홈과 묶인 카탈로그 slug로 저장해도 청약홈 분양이 저장된 것이다', () => {
  const linked = { ...catalogSale, regions: ['경상북도 영주시'], title: '트리븐 가흥' };
  const [n] = toCalendarNotices(
    input({
      catalog: [linked],
      sales: [{ ...applyhome, catalogSlugs: ['lh-1'] }],
      savedSlugs: ['lh-1'],
    }),
  );
  assert.equal(n.key, 'applyhome-100');
  assert.equal(n.saved, true);
  assert.ok(n.stages.length > 0);
});

test('조건 일치는 지도와 같다', () => {
  const rentals = [rental];
  const base = { catalog: rentals, sales: [applyhome] };
  assert.deepEqual(
    toCalendarNotices(input(base)).map(({ matchesConditions }) => matchesConditions),
    [false, false],
  );
  // 희망 지역이 서울이면 서울 임대만 맞고, 경북 분양은 맞지 않는다.
  const seoul = toCalendarNotices(input({ ...base, household: household({}) }));
  assert.deepEqual(
    seoul.map(({ key, matchesConditions }) => [key, matchesConditions]),
    [
      ['rent-1', true],
      ['applyhome-100', false],
    ],
  );
  // 희망 지역이 경북이면 분양에 희망 지역 표시가 붙는다.
  const gyeongbuk = toCalendarNotices(
    input({ ...base, household: household({ desired_regions: ['경상북도'] }) }),
  );
  assert.equal(gyeongbuk.find(({ key }) => key === 'applyhome-100').matchesConditions, true);
  // 임대는 판정이 부적합이면 맞지 않는다.
  const rich = household({
    housing_conditions: {
      assessedHouseholdIncomeKrw: 9000000,
      totalAssetsKrw: 100000000,
      hasVehicle: false,
      pregnant: false,
    },
  });
  const [ineligible] = toCalendarNotices(
    input({ catalog: rentals, facts: [factsRow(rental, facts())], household: rich }),
  );
  assert.equal(ineligible.matchesConditions, false);
});

test('지도에 있는 공고만 mapHref를 갖는다', () => {
  const result = toCalendarNotices(
    input({
      catalog: [rental, { ...rental, slug: 'rent-2' }],
      sales: [applyhome],
      mapHrefs: new Map([['rent-1', '/map?notice=rent-1']]),
    }),
  );
  assert.deepEqual(
    result.map(({ key, mapHref }) => [key, mapHref]),
    [
      ['rent-1', '/map?notice=rent-1'],
      ['rent-2', null],
      ['applyhome-100', null],
    ],
  );
});

test('정리된 상세가 있는 청약홈 공고는 그 상세를 열고 나머지는 그대로다', () => {
  const fields = {
    catalog: [catalogSale],
    sales: [{ ...applyhome, catalogSlugs: ['lh-1'] }],
    savedSlugs: ['lh-1'],
  };
  const briefs = [{ notice_slug: 'lh-1', document_version: housingDocumentVersion(catalogSale) }];
  const [before] = toCalendarNotices(input(fields));
  assert.equal(before.href, '/housing/sales/100');
  assert.deepEqual(toCalendarNotices(input({ ...fields, briefs })), [
    { ...before, href: '/housing/lh-1' },
  ]);
});

test('접수가 끝나지 않은 공고는 여는 상세의 조건 결과를 갖는다', () => {
  const match = { tone: 'good', headline: '내 조건 3개 모두 맞아요' };
  const closed = { ...rental, slug: 'rent-closed', startsOn: '2026-11-01', endsOn: '2026-12-01' };
  const matches = new Map(
    [rental, closed, catalogSale].map(({ slug }) => [`/housing/${slug}`, match]),
  );
  const notices = toCalendarNotices(input({ catalog: [rental, closed, catalogSale], matches }));
  assert.deepEqual(
    notices.map((notice) => [notice.key, notice.match]),
    [
      ['rent-1', match],
      ['rent-closed', null],
      ['lh-1', match],
    ],
  );
  assert.equal(toCalendarNotices(input({ catalog: [rental] }))[0].match, null);
});

test('선착순은 시작일부터 접수 중으로 보고, 게시 기한이 지나면 끝난 공고로 본다', () => {
  const rolling = { ...rental, startsOn: '2026-12-01', endsOn: '2027-06-30' };
  const ended = { ...rolling, slug: 'rent-ended', endsOn: '2026-12-10' };
  const notices = toCalendarNotices(
    input({
      catalog: [rolling, ended],
      facts: [rolling, ended].map((notice) => ({
        ...factsRow(notice, facts()),
        mentionsRolling: true,
      })),
    }),
  );
  assert.deepEqual(
    notices.map(({ key, rolling: isRolling, status }) => [key, isRolling, status]),
    [
      ['rent-1', true, '접수 중'],
      ['rent-ended', false, '접수 종료'],
    ],
  );
});

test('정리하지 않은 청약홈 공고도 남은 날과 분양가를 적는다', () => {
  const sale = {
    ...applyhome,
    houseTypes: [{ name: '084.9A', topPriceManwon: 40000, generalUnits: 1, specialUnits: 0 }],
  };
  const [notice] = toCalendarNotices(input({ sales: [sale] }));
  assert.deepEqual(notice.countdown, { text: 'D-1', urgent: true });
  assert.deepEqual(notice.prices, [{ label: '분양가', amount: '4억원부터' }]);
});

test('마감 시각이 지난 공고는 마감일이 오늘이어도 끝난 공고로 표시한다', () => {
  const application = (closesAt) =>
    facts({ application: { opensAt: '2026-12-10', closesAt, methods: [] } });
  const at = (closesAt) =>
    toCalendarNotices(
      input({ catalog: [rental], facts: [factsRow(rental, application(closesAt))] }),
    )[0];
  assert.equal(at('2026-12-15T10:00').closed, true);
  assert.equal(at('2026-12-15T18:00').closed, false);
});
