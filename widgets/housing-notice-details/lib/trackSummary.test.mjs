import assert from 'node:assert/strict';
import { test } from 'node:test';

import { TrackVerdict } from '../../../entities/housing-notices/lib/assessSupplyTracks.ts';
import { MatchTone } from '../../../entities/housing-notices/model/noticeMatch.ts';
import { MatchAction } from './matchSummary.ts';
import { trackAction, trackSummary } from './trackSummary.ts';

const { FITS, CHECK, OTHER, BLOCKED, CLOSED } = TrackVerdict;
const result = (verdict, { name = '일반공급', items = [], assetLabels = [] } = {}) => ({
  track: { name, assetLabels, selfChecks: [], requiresAny: [] },
  verdict,
  isClosed: verdict === CLOSED,
  items,
  stages: [],
});
const unknown = (key, missing) => ({ key, label: key, status: '확인 필요', reason: '', missing });

test('신청할 수 있어 보이는 유형의 수가 제목이고 머리의 한 줄도 같다', () => {
  const summary = trackSummary([result(FITS), result(FITS), result(CHECK), result(OTHER)]);
  assert.equal(summary.tone, MatchTone.GOOD);
  assert.equal(summary.title, '2개 유형에 신청할 수 있어 보여요');
  assert.equal(summary.headline, summary.title);
  assert.equal(summary.description, '확인할 유형도 1개 있어요.');
});

test('특별공급과 일반공급이 함께 맞아도 중복 신청이나 당첨 가능성을 말하지 않는다', () => {
  const summary = trackSummary([
    result(FITS, { name: '신혼부부 특별공급' }),
    result(FITS, { name: '일반공급' }),
  ]);
  assert.doesNotMatch(Object.values(summary).join(' '), /중복|함께 신청|모두 신청|순위|당첨/);
});

test('부동산이나 공고 전체의 직접 확인할 조건이 남았으면 함께 알린다', () => {
  const remind = /직접 확인할 조건이 남아 있어요/;
  const property = result(FITS, { assetLabels: ['부동산 기준 부동산 215,500천원 이하'] });
  assert.match(trackSummary([property]).description, remind);
  assert.match(trackSummary([result(FITS)], { hasSelfChecks: true }).description, remind);
  assert.doesNotMatch(trackSummary([result(FITS)]).description, remind);
});

test('맞는 유형이 없고 확인할 유형이 있으면 그 수를 말한다', () => {
  const summary = trackSummary([result(CHECK), result(BLOCKED), result(CLOSED)]);
  assert.equal(summary.tone, MatchTone.CHECK);
  assert.equal(summary.title, '확인할 유형이 1개 있어요');
  assert.equal(summary.headline, summary.title);
});

test('모두 맞지 않거나 다른 유형이면 맞는 공급 유형이 없다고 한다', () => {
  for (const verdicts of [[BLOCKED, OTHER], [OTHER], [BLOCKED]]) {
    const summary = trackSummary(verdicts.map((verdict) => result(verdict)));
    assert.equal(summary.tone, MatchTone.BLOCKED);
    assert.equal(summary.title, '맞는 공급 유형이 없어요');
  }
});

test('끝난 유형이 섞여 있으면 접수가 남은 유형만 두고 말한다', () => {
  const summary = trackSummary([result(BLOCKED), result(CLOSED)]);
  assert.equal(summary.title, '맞는 공급 유형이 없어요');
  assert.match(summary.description, /접수가 남은 유형/);
});

test('모두 끝났으면 접수가 끝났다고 한다', () => {
  const summary = trackSummary([result(CLOSED), result(CLOSED)]);
  assert.equal(summary.tone, MatchTone.BLOCKED);
  assert.equal(summary.title, '접수가 끝난 유형만 남았어요');
});

test('맞지 않던 유형까지 모두 끝나도 접수가 끝났다고 한다', () => {
  const summary = trackSummary([result(CLOSED), { ...result(OTHER), isClosed: true }]);
  assert.equal(summary.title, '접수가 끝난 유형만 남았어요');
  const left = trackSummary([{ ...result(OTHER), isClosed: true }, result(OTHER)]);
  assert.equal(left.title, '맞는 공급 유형이 없어요');
  assert.match(left.description, /접수가 남은 유형/);
});

test('버튼은 결론에 맞는 하나만 고른다', () => {
  assert.deepEqual(trackAction([result(FITS)], true), { kind: MatchAction.ALERT });
  assert.equal(trackAction([result(FITS)], false), null);
  assert.deepEqual(trackAction([result(BLOCKED)], true), { kind: MatchAction.OTHERS });
  const residence = unknown('residence');
  const income = unknown('income', 'dualIncome');
  const blockedAsset = unknown('totalAssets', 'totalAssetsKrw');
  assert.deepEqual(
    trackAction(
      [result(CHECK, { items: [residence, income] }), result(BLOCKED, { items: [blockedAsset] })],
      false,
    ),
    { kind: MatchAction.INPUT, item: income },
  );
  assert.deepEqual(trackAction([result(CHECK, { items: [residence] })], false), {
    kind: MatchAction.SOURCE,
    item: residence,
  });
  assert.equal(trackAction([result(CHECK)], false), null);
});
