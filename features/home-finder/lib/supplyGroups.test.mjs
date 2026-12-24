import assert from 'node:assert/strict';
import test from 'node:test';

import { mergeTieredUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import {
  finderPlan,
  groupFigures,
  groupHomes,
  moveInOf,
  mySupplyGroup,
  supplyNames,
} from './supplyGroups.ts';
import { toFinderHomes } from './toFinderHomes.ts';

const seoul = '서울특별시 강서구';
/** 한 줄은 [단지, 공급 유형, 면적, 호수, 보증금, 월세]. 이름이 같으면 같은 단지다. */
const homesOf = (rows) =>
  toFinderHomes(
    mergeTieredUnits(
      [...Map.groupBy(rows, ([name]) => name)].map(([name, units]) => ({
        name,
        address: `${seoul} ${name}`,
        units: units.map(([, supplyType, area, count, depositKrw, monthlyRentKrw]) => ({
          supplyType,
          houseType: String(area),
          exclusiveAreaM2: area,
          count,
          depositKrw,
          monthlyRentKrw,
        })),
      })),
    ),
    [],
  );

const newlywedRows = [
  ['고덕자이', 48.68, 6, 127_200_000, 510_000],
  ['북서울자이폴라리스', 38.92, 10, 101_430_000, 414_000],
  ['힐스테이트 청계', 48.98, 4, 130_400_000, 512_000],
  ['e편한세상 청계센트럴포레', 46.92, 6, 149_650_000, 535_000],
  ['마포더클래시', 43.27, 22, 136_000_000, 534_000],
  ['연희파크 푸르지오', 59.98, 5, 155_200_000, 595_000],
  ['방배아트자이', 59.98, 2, 215_200_000, 844_000],
  ['디에이치 반포 라클라스', 59.99, 24, 231_200_000, 904_000],
  ['힐스테이트서울숲리버', 38.2, 18, 188_400_000, 714_000],
  ['롯데캐슬 골든힐스', 59.93, 4, 140_800_000, 550_000],
  ['풍납동269-28 행복주택', 41.81, 13, 136_800_000, 536_000],
  ['신목동 파라곤', 59.71, 3, 148_000_000, 580_000],
  ['호반써밋목동', 39.94, 6, 124_320_000, 466_000],
  ['녹번역이편한세상캐슬', 39.95, 9, 152_460_000, 555_000],
  ['한양수자인 사가정파크', 59.98, 8, 154_400_000, 552_000],
].map(([name, ...rest]) => [name, '신혼부부', ...rest]);
/** sh-315316. 신혼부부는 모두, 나머지 유형은 일부 */
const happyRows = [
  ['원에디션강남', '청년 소득있음', 22.64, null, 84_960_000, 339_000],
  ['원에디션강남', '청년 소득없음', 22.64, null, 80_240_000, 320_000],
  ['초행지붕-동소문', '청년 소득있음', 18, null, 30_240_000, 126_000],
  ['초행지붕-동소문', '청년 소득없음', 18, null, 28_560_000, 119_000],
  ['가양동 1457-1', '고령자', 16.05, 5, 39_520_000, 171_000],
  ['초행지붕-수유', '대학생', 20.02, 4, 38_760_000, 162_000],
  ['숲에리움', '주거급여수급자', 22.38, 6, 55_200_000, 235_000],
  ...newlywedRows,
];
const happyTargets = [
  '대학생',
  '청년',
  '신혼부부',
  '예비신혼부부',
  '한부모가족',
  '고령자',
  '수급자·차상위',
];
const happy = finderPlan(homesOf(happyRows), happyTargets, 'rent');

/** sh-315160 */
const mirinaeRows = [
  ['마곡 16단지', '신규공급 일반', 51.3, 60, 426_660_000, 0],
  ['래미안포레', '재공급(예비) 일반', 59.97, 4, 514_020_000, 0],
  ['마곡엠밸리17단지', '재공급(예비) 주거약자', 59.4, 10, 526_500_000, 0],
];
/** rent-21656. 모집 호수는 원문에 없는 줄이 많다. */
const bucheonRows = [
  ['부천옥길', '대학생 계층', 16.75, null, 26_856_000, 111_900],
  ['부천옥길', '청년 계층', 16.75, null, 28_436_000, 118_480],
  ['부천옥길', '신혼부부·한부모가족', 36.14, 60, 69_624_000, 290_100],
  ['부천중동', '청년 계층 소득無', 16.34, null, 24_918_000, 103_820],
  ['부천중동', '청년 계층 소득有', 16.34, null, 26_384_000, 109_930],
  ['부천중동', '신혼부부', 36.79, 20, 68_220_000, 284_250],
];

const names = (homes) => homes.map(({ name }) => name);
const groupNamed = (plan, label) => plan.groups.find((group) => group.label === label);

test('계층 이름으로 나뉜 공고는 유형을 먼저 고른다', () => {
  assert.equal(happy.mode, 'supply');
  assert.deepEqual(
    happy.groups.map(({ label }) => label),
    ['신혼부부', '청년', '고령자', '대학생', '주거급여수급자'],
  );
  assert.equal(happy.excluded, null);
  assert.deepEqual(groupNamed(happy, '신혼부부'), {
    id: '신혼부부',
    label: '신혼부부',
    types: ['신혼부부'],
    placeCount: 15,
    units: 140,
    minPriceKrw: 414_000,
    note: null,
  });
});

test('소득에 따라 두 번 나온 청년 집은 소득이 없을 때 금액만 남긴다', () => {
  const youth = groupNamed(happy, '청년');
  assert.deepEqual(youth.types, ['청년 소득없음']);
  assert.equal(youth.placeCount, 2);
  assert.equal(youth.units, null);
  assert.equal(youth.minPriceKrw, 119_000);
  assert.equal(youth.note, '소득이 없을 때 금액이에요. 소득이 있으면 조금 더 비싸요.');
  const homes = groupHomes(youth, happy.homes);
  assert.deepEqual(
    homes.map(({ monthlyRentKrw }) => monthlyRentKrw),
    [320_000, 119_000],
  );
});

test('소득이 없을 때의 집이 따로 없으면 소득있음 집을 빼지 않는다', () => {
  const rows = [...newlywedRows, ['원에디션강남', '청년 소득있음', 22.64, 3, 1, 339_000]];
  const youth = groupNamed(finderPlan(homesOf(rows), happyTargets, 'rent'), '청년');
  assert.deepEqual([youth.types, youth.units, youth.note], [['청년 소득있음'], 3, null]);
});

test('일부 집만 소득으로 나뉘면 어느 집의 금액인지 알린다', () => {
  const youth = groupNamed(finderPlan(homesOf(bucheonRows), happyTargets, 'rent'), '청년');
  assert.deepEqual(youth.types, ['청년 계층', '청년 계층 소득無']);
  assert.equal(
    youth.note,
    "'청년 계층 소득無' 집은 소득이 없을 때 금액이에요. 소득이 있으면 조금 더 비싸요.",
  );
});

test('신혼부부만 신청하는 공고는 유형을 묻지 않고 주거약자용 집을 뺀다', () => {
  const plan = finderPlan(homesOf(mirinaeRows), ['신혼부부', '예비신혼부부'], 'deposit');
  assert.equal(plan.mode, 'newlywed');
  assert.deepEqual(plan.groups, []);
  assert.deepEqual(names(plan.homes), ['마곡 16단지', '래미안포레']);
  assert.deepEqual(plan.excluded, { units: 10 });
});

test('입주 시기는 공급 유형 이름에서 읽는다', () => {
  assert.equal(moveInOf('신규공급 일반'), 'new');
  assert.equal(moveInOf('재공급(예비) 일반'), 'waitlist');
  assert.equal(moveInOf('재공급 공사 건설형 일반공급(일반) 예비입주자'), 'waitlist');
  assert.equal(moveInOf('신규공급 예비입주자'), null);
  assert.equal(moveInOf('일반'), null);
});

test('계층으로 나뉘지 않은 공고는 유형 이름을 그대로 둔다', () => {
  // sh-315155. 한 집에 두 유형이 있으면 주거약자 유형만 뺀다
  const jeonse = finderPlan(
    homesOf([
      ['수서', '재공급 공사 건설형 일반공급(일반) 예비입주자', 39.6, null, 300_000_000, 0],
      ['수서', '재공급 공사 건설형 일반공급(주거약자) 예비입주자', 39.6, null, 300_000_000, 0],
      ['마곡', '신규공급 우선공급', 59, 3, 400_000_000, 0],
    ]),
    ['일반', '고령자', '장애인', '다자녀', '기타'],
    'deposit',
  );
  assert.equal(jeonse.mode, 'plain');
  assert.deepEqual(jeonse.homes.map(supplyNames), [
    ['재공급 공사 건설형 일반공급(일반) 예비입주자'],
    ['신규공급 우선공급'],
  ]);
  assert.deepEqual(jeonse.excluded, { units: null });

  // sh-314150, rent-21640: 계층이 하나뿐이거나 누구나 신청하는 유형이 있다
  for (const types of [
    ['자립준비청년 우선공급 · 신규공급', '자립준비청년 우선공급 · 재공급'],
    ['일반공급', '우선공급(주거급여수급자)'],
    ['청년', '대학생·청년'],
  ]) {
    const homes = homesOf(types.map((type, i) => [`단지${i}`, type, 30, 1, 1_000_000, 100_000]));
    assert.equal(finderPlan(homes, happyTargets, 'rent').mode, 'plain', types.join());
  }
});

test('소득 구간이나 순위로 합쳐진 집만 있으면 유형을 묻지 않는다', () => {
  // lh-2015122300021157, rent-21658
  for (const [low, high] of [
    ['소득 80% 이하 · 시중시세 70%', '소득 80% 초과 · 시중시세 80%'],
    ['청년 1순위', '청년 2순위, 3순위'],
  ]) {
    const homes = homesOf([
      ['강남역삼동', low, 27.74, 1, 277_446_000, 309_950],
      ['강남역삼동', high, 27.74, 1, 317_081_000, 347_110],
    ]);
    const plan = finderPlan(homes, ['신혼부부', '신생아가구', '청년'], 'deposit');
    assert.equal(plan.mode, 'plain');
    assert.equal(plan.homes.length, 1);
    assert.deepEqual(supplyNames(plan.homes[0]), [low, high]);
  }
});

test('금액 구간으로 합친 집은 어느 구간의 유형을 골라도 남는다', () => {
  const plan = finderPlan(
    homesOf([
      ['강남역삼동', '청년 1순위', 27.74, 1, 1_000_000, 200_000],
      ['강남역삼동', '청년 2순위', 27.74, 1, 2_000_000, 250_000],
      ['고덕자이', '신혼부부', 48.68, 6, 127_200_000, 510_000],
    ]),
    happyTargets,
    'rent',
  );
  for (const label of ['청년 1순위', '청년 2순위']) {
    const group = groupNamed(plan, label);
    assert.deepEqual(names(groupHomes(group, plan.homes)), ['강남역삼동'], label);
    assert.deepEqual([group.placeCount, group.units], [1, 1]);
  }
});

test('주거약자용 집뿐이면 빼지 않고, 같은 집이 두 유형으로 나오면 호수를 말하지 않는다', () => {
  const only = homesOf([['마곡', '무장애 일반', 30, 2, 1_000_000, 100_000]]);
  const kept = finderPlan(only, ['일반'], 'rent');
  assert.deepEqual([kept.homes.length, kept.excluded], [1, null]);

  // sh-313610. 85호가 금액마다 한 번씩 적혀 있다
  const { homes, excluded } = finderPlan(
    homesOf([
      ['상계', '일반 · 일반 등', 26, 40, 2_000_000, 50_000],
      ['상계', '무장애·고령자 · 생계·의료급여 수급자 등', 26, 5, 1_000_000, 40_000],
      ['상계', '무장애·고령자 · 일반 등', 26, 5, 3_000_000, 70_000],
    ]),
    ['고령자', '기타'],
    'rent',
  );
  assert.equal(homes.length, 1);
  assert.deepEqual(excluded, { units: null });
});

const asOf = '2026-12-23';
const profile = (marriage_status, registered = null, conditions = {}) => ({
  desired_regions: [],
  marriage_status,
  marriage_registered_on: registered,
  household_size: null,
  housing_conditions: conditions,
});
const mine = (plan, household) => mySupplyGroup(plan, household, asOf)?.label ?? null;

test('내 조건에 맞는 유형을 하나로 정할 수 있을 때만 고른다', () => {
  assert.equal(mine(happy, profile('married', '2023-12-01')), '신혼부부');
  assert.equal(mine(happy, profile('prospective')), '신혼부부');
  assert.equal(mine(happy, profile('married', '2015-12-01')), null);
  assert.equal(mine(happy, profile('married')), null);
  assert.equal(mine(happy, profile(null)), null);
  assert.equal(mine(happy, null), null);
  const single = (applicantBirthYear, employmentStatus) =>
    profile('other', null, { applicantBirthYear, employmentStatus, children: [] });
  assert.equal(mine(happy, single(1997, 'employed')), '청년');
  assert.equal(mine(happy, single(1955, 'other')), '고령자');
  assert.equal(mine(happy, single(1980, 'student')), '대학생');
  // 학생은 청년으로도 신청할 수 있다
  assert.equal(mine(happy, single(2003, 'student')), null);
});

test('신혼부부가 신청할 유형이 둘이면 고르지 않는다', () => {
  const plan = finderPlan(homesOf(bucheonRows), happyTargets, 'rent');
  assert.equal(plan.mode, 'supply');
  assert.deepEqual(
    plan.groups.map(({ label }) => label).toSorted(),
    ['대학생', '신혼부부', '신혼부부·한부모가족', '청년'].toSorted(),
  );
  assert.equal(mine(plan, profile('married', '2023-12-01')), null);
  assert.equal(
    mine(finderPlan(homesOf(mirinaeRows), ['신혼부부'], 'deposit'), profile('prospective')),
    null,
  );
});

const texts = (plan, label, basis = 'rent') =>
  groupFigures(groupNamed(plan, label), plan.homes, basis).map(
    (cell) => `${cell.label} ${cell.value}`,
  );

test('머리 숫자는 고른 유형의 집만 센다', () => {
  assert.deepEqual(texts(happy, '신혼부부'), [
    '신혼부부 집 15개 단지 · 140호',
    '면적 38~59㎡',
    '보증금 1억 143만원부터',
    '월세 41만 4,000원부터',
  ]);
  assert.equal(texts(happy, '청년')[0], '청년 집 2개 단지');
  assert.equal(texts(happy, '신혼부부', 'deposit')[2], '전세금 1억 143만원부터');
});

test('모르는 숫자는 0으로 적지 않고 칸을 뺀다', () => {
  const plan = finderPlan(
    homesOf([...happyRows, ['고척', '장애인', null, null, null, null]]),
    happyTargets,
    'rent',
  );
  assert.deepEqual(texts(plan, '장애인'), ['장애인 집 1개 단지']);
  assert.equal(groupNamed(plan, '장애인').minPriceKrw, null);
});
