import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TrackVerdict } from '../../../entities/housing-notices/lib/assessSupplyTracks.ts';
import { sale1534 } from '../../../entities/housing-notices/lib/supplyTracks.fixture.mjs';
import { noLimitText, trackChecks, trackLine, trackNeeds } from './trackTexts.ts';

const { FITS, CHECK, BLOCKED, CLOSED } = TrackVerdict;
const track = (fields) => ({
  name: '일반공급',
  requiresAny: [],
  incomeLabels: [],
  assetLabels: [],
  selfChecks: [],
  ...fields,
});
const item = (label, status, key = label) => ({ key, label, status, reason: '' });
const result = (verdict, items = [], fields) => ({
  track: track(fields),
  verdict,
  items,
  stages: [],
});
const facts = (...labels) => ({ assets: labels.map((label) => ({ label })) });

const BASE = '부동산 기준(일반공급 전용면적 60㎡ 이하) 부동산 215,500천원 이하';
const ONE = '부동산 기준(2023.3.28. 이후 출생 자녀 1명) 부동산 237,050천원 이하';

test('부동산 기준은 금액과 함께 직접 확인할 조건 앞에 둔다', () => {
  const mine = track({ assetLabels: [BASE] });
  assert.deepEqual(trackChecks(mine, ['세대주여야 해요'], facts(BASE), [mine]), [
    '부동산(건물+토지)이 2억 1,550만원 이하여야 해요',
    '세대주여야 해요',
  ]);
});

test('자녀가 있을 때의 부동산 기준은 유형에 연결되지 않았어도 함께 적는다', () => {
  const mine = track({ assetLabels: [BASE] });
  assert.deepEqual(trackChecks(mine, [], facts(BASE, ONE), [mine]), [
    '부동산(건물+토지)이 2억 1,550만원 이하여야 해요. 2023.3.28. 이후 출생 자녀 1명이면 2억 3,705만원 이하예요',
  ]);
  const { facts: sale, tracks } = sale1534;
  const general = tracks.find(({ name }) => name === '일반공급');
  assert.deepEqual(trackChecks(general, [], sale, tracks), [
    '부동산(건물+토지)이 2억 1,550만원 이하여야 해요. 2023.3.28. 이후 출생한 자녀 1명이면 2억 3,705만원, 2023.3.28. 이후 출생한 자녀 2명 이상이면 2억 5,860만원 이하예요',
  ]);
});

test('부동산 기준이 없는 유형에는 다른 유형의 기준을 적지 않는다', () => {
  const none = track({ assetLabels: ['기준 없음(일반공급)'] });
  assert.deepEqual(trackChecks(none, [], facts(BASE, ONE), [none]), []);
});

test('금액을 읽지 못한 부동산 기준은 유형에 적힌 말로 알리고, 그것도 없으면 확인하게 한다', () => {
  const label = '부동산 기준(일반공급)';
  const stated = track({ assetLabels: [label], selfChecks: ['부동산은 2억원 이하여야 해요'] });
  assert.deepEqual(trackChecks(stated, [], facts(label), [stated]), [
    '부동산은 2억원 이하여야 해요',
  ]);
  const bare = track({ assetLabels: [label] });
  assert.deepEqual(trackChecks(bare, [], facts(label), [bare]), [
    '부동산 금액 기준을 공고에서 확인해 주세요',
  ]);
});

test('한 줄 결과는 무엇을 확인할지 적는다', () => {
  assert.equal(trackLine(result(FITS), []), '신청할 수 있어 보여요');
  assert.equal(
    trackLine(result(FITS), ['부동산(건물+토지)이 …']),
    '신청할 수 있어 보여요 · 직접 확인할 조건 1개',
  );
  const items = [item('소득', '적합'), item('거주지', '확인 필요'), item('대상', '확인 필요')];
  assert.equal(trackLine(result(CHECK, items), []), '거주지·대상 확인 필요');
  assert.equal(
    trackLine(result(CHECK, items), ['a', 'b']),
    '거주지·대상 확인 필요 · 직접 확인할 조건 2개',
  );
  assert.equal(trackLine(result(CHECK), ['a']), '직접 확인할 조건 1개');
  assert.equal(trackLine(result(CHECK), []), '공고에서 확인 필요');
  assert.equal(trackLine(result(BLOCKED, [item('소득', '부적합')]), []), '소득 조건이 맞지 않아요');
  assert.equal(trackLine(result(CLOSED), ['a']), '접수 종료');
});

test('소득과 총자산을 보지 않는 유형은 기준이 없다고 적는다', () => {
  const none = ['기준 없음(일반공급)'];
  const car = { incomeLabels: none, assetLabels: [...none, '일반공급 자동차'] };
  assert.equal(
    noLimitText(result(FITS, [item('자동차', '적합', 'car')], car)),
    '소득·총자산 기준 없음',
  );
  assert.equal(
    noLimitText(result(FITS, [], { incomeLabels: none, assetLabels: [BASE] })),
    '소득 기준 없음',
  );
  assert.equal(
    noLimitText(
      result(CHECK, [item('소득', '확인 필요', 'income')], { incomeLabels: none, assetLabels: [] }),
    ),
    null,
  );
  // 적지 않은 것은 기준이 없는 것과 다르다.
  assert.equal(noLimitText(result(CHECK)), null);
});

test('자동차 기준도 없으면 자산 기준이 없다고 적는다', () => {
  const none = ['기준 없음(일반공급)'];
  const fields = { incomeLabels: none, assetLabels: none };
  assert.equal(noLimitText(result(FITS, [], fields)), '소득·자산 기준 없음');
});

test('다른 유형에는 직접 확인할 조건이 없어도 필요한 조건을 적는다', () => {
  assert.deepEqual(trackNeeds(track({ name: '신생아 특별공급', requiresAny: ['2세 미만 자녀'] })), [
    '2세 미만 자녀 대상이에요',
  ]);
  assert.deepEqual(trackNeeds(track({ name: '주거급여수급자' })), [
    '주거급여수급자만 신청할 수 있어요',
  ]);
  assert.deepEqual(trackNeeds(track({ name: '기관추천 특별공급', requiresAny: ['기관 추천'] })), [
    '기관 추천 대상이에요',
  ]);
});

test('사전청약 당첨자에게 필요한 조건을 기관 추천이라고 하지 않는다', () => {
  const only = '사전청약 당첨자만 신청할 수 있어요';
  assert.deepEqual(trackNeeds(track({ name: '사전청약 당첨자' })), [only]);
  assert.deepEqual(trackNeeds(track({ name: '사전청약 당첨자', selfChecks: [only] })), [only]);
});
