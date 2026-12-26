import assert from 'node:assert/strict';
import test from 'node:test';

import { HousingKindGroup, housingKindGroup } from './housingKindGroup.ts';

const groupOf = (kind, supplyType, title = '입주자 모집공고') =>
  housingKindGroup({ kind, supplyType, title });

const names = {
  [HousingKindGroup.HAPPY]: ['행복주택', '행복주택(신혼희망)'],
  [HousingKindGroup.PURCHASED]: [
    '매입임대',
    '매입임대주택',
    '수요자맞춤형',
    '도시형생활주택',
    '희망하우징',
    '사회주택',
    '집주인임대',
    '두레주택',
  ],
  [HousingKindGroup.PUBLIC_RENTAL]: [
    '국민임대',
    '영구임대',
    '영구임대주택',
    '공공임대',
    '통합공공임대',
    '국민공공임대주택',
    '6년 공공임대주택',
  ],
  [HousingKindGroup.LONG_TERM]: ['장기전세', '장기전세주택', '장기안심주택'],
  [HousingKindGroup.YOUTH_SAFE]: ['청년안심주택(민간임대)', '청년안심주택(공공임대)'],
};
const saleNames = [
  '분양주택',
  '주택분양',
  '공공분양(신혼희망)',
  '이익공유형 분양주택',
  '지분적립형',
  '',
];

test('every rental type name goes to its group', () => {
  for (const [group, types] of Object.entries(names))
    for (const type of types) assert.equal(groupOf('임대', type), group, type);
});

test('only 민영 is a private sale', () => {
  for (const type of saleNames) assert.equal(groupOf('분양', type), HousingKindGroup.PUBLIC_SALE);
  assert.equal(groupOf('분양', '민영'), HousingKindGroup.PRIVATE_SALE);
});

test('the title decides when the type name is blank or misleading', () => {
  assert.equal(
    groupOf('임대', '', '2026년 제2차 일반주택형 미리내집 입주자 모집공고'),
    HousingKindGroup.PURCHASED,
  );
  assert.equal(
    groupOf('임대', '장기전세주택', '제9차 장기전세주택2(미리내집) 입주자 모집 공고'),
    HousingKindGroup.LONG_TERM,
  );
  assert.equal(
    groupOf('임대', '사회주택', '[토지임대부 사회주택] 옥류서원'),
    HousingKindGroup.PURCHASED,
  );
  assert.equal(groupOf('임대', '', '마곡 이음스테이(도전숙)'), HousingKindGroup.OTHER);
});
