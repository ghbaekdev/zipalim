import assert from 'node:assert/strict';
import test from 'node:test';

import { noticeBrief } from './noticeBrief.ts';

const source = { documentHash: 'a'.repeat(64), page: 2 };
const brief = {
  lead: '방배동에 새로 짓는 청년안심주택 9세대예요.',
  points: [
    { label: '비용', text: '보증금은 5,000만원이에요.', source },
    { label: '주의', text: '한 사람이 한 곳만 신청할 수 있어요.', source },
  ],
  questions: [{ question: '부부도 되나요?', answer: '네.', source }],
  selfChecks: [],
  contractDepositPercent: { value: 10, source },
  priceTiers: [
    {
      supplyType: '청년 특별공급',
      label: '소득 80% 이하',
      incomeOverKrwByHouseholdSize: null,
      incomeUpToKrwByHouseholdSize: { 2: 4693016 },
      source,
    },
  ],
  supplyTracks: [],
  paymentPlans: [],
  depositOptions: [],
  homeSelection: 'listed',
  support: [],
};

test('a complete brief is returned as it is', () => {
  assert.deepEqual(noticeBrief({ brief }), brief);
});

test('a missing or malformed brief is null', () => {
  const [point] = brief.points;
  for (const value of [
    undefined,
    null,
    {},
    [],
    'x',
    { ...brief, lead: ' ' },
    { ...brief, lead: 1 },
    { ...brief, points: undefined },
    { ...brief, points: '비용' },
    { ...brief, points: [] },
    { ...brief, points: [point, null] },
    { ...brief, points: [point, { ...point, label: '장점' }] },
    { ...brief, points: [point, { ...point, text: '' }] },
    { ...brief, points: [point, { ...point, source: undefined }] },
  ])
    assert.equal(noticeBrief({ brief: value }), null, JSON.stringify(value));
  assert.equal(noticeBrief({}), null);
});

test('a list that is missing becomes empty and the rest stays', () => {
  const { priceTiers, ...rest } = brief;
  assert.ok(priceTiers.length);
  assert.deepEqual(noticeBrief({ brief: rest }), { ...rest, priceTiers: [] });
  const { lead, points } = brief;
  assert.deepEqual(noticeBrief({ brief: { lead, points } }), {
    lead,
    points,
    questions: [],
    selfChecks: [],
    contractDepositPercent: null,
    priceTiers: [],
    supplyTracks: [],
    paymentPlans: [],
    depositOptions: [],
    homeSelection: null,
    support: [],
  });
});

test('questions and self checks without text or a usable source are dropped', () => {
  const [question] = brief.questions;
  const check = { title: '5년 무주택', text: '부부 모두 집이 없어야 해요.', source };
  const sheet = { documentHash: 'b'.repeat(64), sheet: '주택 목록' };
  const badSources = [undefined, null, 'x', {}, { page: 2 }, { documentHash: 'a' }];
  const badItems = (item) => [
    null,
    'x',
    ...Object.keys(item).map((key) => ({ ...item, [key]: key === 'source' ? undefined : ' ' })),
    ...badSources.map((value) => ({ ...item, source: value })),
    { ...item, source: { documentHash: 'a', page: 0 } },
  ];
  const result = noticeBrief({
    brief: {
      ...brief,
      questions: [...badItems(question), question],
      selfChecks: [...badItems(check), check, { ...check, source: sheet }],
    },
  });
  assert.deepEqual(result.questions, [question]);
  assert.deepEqual(result.selfChecks, [check, { ...check, source: sheet }]);
});
