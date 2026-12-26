import assert from 'node:assert/strict';
import { test } from 'node:test';

import { trackUnitTexts } from './trackUnits.ts';

const track = (name, units) => ({ name, units });

test('면적별 줄이 한 합계를 되풀이하면 합친 수라고 적는다', () => {
  // sale-1539: 295 + 99 = 394. 41세대인 유형 셋은 따로 뽑는다.
  const tracks = [
    track('기관추천 특별공급', 41),
    track('다자녀가구 특별공급', 41),
    track('신혼부부 특별공급', 41),
    track('그 밖의 특별공급', 172),
    track('일반공급 · 60㎡ 이하', 99),
    track('일반공급 · 60㎡ 초과', 99),
  ];
  assert.deepEqual(trackUnitTexts(tracks, 394, '세대'), [
    '41세대',
    '41세대',
    '41세대',
    '172세대',
    '두 면적 합쳐 99세대',
    '두 면적 합쳐 99세대',
  ]);
});

test('면적이 아닌 유형은 몇 개를 합친 수인지 적는다', () => {
  // rent-21693: 대학생과 청년은 주택형별로 합쳐 추첨한다. 17호인 두 계층은 따로 뽑는다.
  const tracks = [
    track('대학생 계층', 184),
    track('청년 계층', 184),
    track('신혼부부·한부모가족 계층', 17),
    track('고령자 계층', 10),
    track('주거급여수급자 계층', 17),
  ];
  assert.deepEqual(trackUnitTexts(tracks, 228, '호'), [
    '2개 유형 합쳐 184호',
    '2개 유형 합쳐 184호',
    '17호',
    '10호',
    '17호',
  ]);
});

test('전체 모집 수로 확인되지 않으면 적힌 수만 적고 모르면 뺀다', () => {
  const same = [track('우선공급', 14), track('일반공급', 14)];
  assert.deepEqual(trackUnitTexts(same, 28, '호'), ['14호', '14호']);
  assert.deepEqual(trackUnitTexts(same, null, '호'), ['14호', '14호']);
  assert.deepEqual(trackUnitTexts(same, 20, '호'), ['14호', '14호']);
  assert.deepEqual(trackUnitTexts([...same, track('청년', null)], 14, '호'), [
    '14호',
    '14호',
    null,
  ]);
});
