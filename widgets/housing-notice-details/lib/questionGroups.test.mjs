import assert from 'node:assert/strict';
import test from 'node:test';

import { HousingSectionId } from '../../../entities/housing-notices/model/housingDetail.ts';
import { questionGroups, QuestionId, withFactGroups, withHomeSelection } from './questionGroups.ts';

const source = { documentHash: 'notice', page: 1 };
const text = (value) => ({ type: 'text', text: value });
const list = (...items) => ({ type: 'list', items });
const table = (caption) => ({ type: 'table', caption, headers: ['항목'], rows: [['값']] });
const section = (id, ...blocks) => ({ id, title: `${id} 제목`, source, blocks });
const groupOf = (sections, id) => questionGroups(sections).groups.find((group) => group.id === id);
const partIds = (parts) => parts.map((part) => part.section.id);

test('14개 섹션의 모든 블록과 목록 항목이 정확히 한 번씩 나온다', () => {
  const sections = Object.values(HousingSectionId).map((id) =>
    section(
      id,
      text(`${id} 문장`),
      list(...[1, 2, 3, 4, 5].map((number) => `[${id}] ${number}`)),
      table(`${id} 첫 표`),
      table(`${id} 둘째 표`),
    ),
  );
  const pieces = (blocks) =>
    blocks.flatMap((block) => (block.type === 'list' ? block.items : [JSON.stringify(block)]));
  const { groups, contact } = questionGroups(sections);
  const drawn = [
    ...groups.flatMap(({ shown, folded, pitfalls }) => [
      ...[...shown, ...folded].flatMap(({ blocks }) => pieces(blocks)),
      ...pitfalls.map(({ tag, text: line }) => `[${tag}] ${line}`),
    ]),
    ...pieces(contact.blocks),
  ];

  assert.equal(contact.id, HousingSectionId.CONTACT);
  assert.deepEqual(drawn.toSorted(), sections.flatMap(({ blocks }) => pieces(blocks)).toSorted());
  assert.deepEqual(
    groups.map(({ id, shown, folded }) => [id, partIds(shown), partIds(folded)]),
    [
      [QuestionId.WHO, [], ['eligibility', 'incomeAssets', 'selection']],
      [QuestionId.HOME, [], ['overview', 'units', 'costs']],
      [QuestionId.STAY, ['residencePeriod'], ['residencePeriod']],
      [QuestionId.WHEN, ['schedule'], ['howToApply', 'moveIn']],
      [QuestionId.PREPARE, ['documents'], ['documents']],
      [QuestionId.PITFALLS, ['pitfalls'], ['pitfalls', 'notes']],
    ],
  );
});

test('묶음의 제목과 탭 이름', () => {
  const { groups } = questionGroups(
    ['units', 'eligibility', 'pitfalls', 'schedule', 'documents', 'residencePeriod'].map((id) =>
      section(id, text(id)),
    ),
  );
  assert.deepEqual(
    groups.map(({ title, tab }) => [title, tab]),
    [
      ['누가 신청할 수 있나요?', '자격 기준'],
      ['어떤 집이고, 얼마인가요?', '집과 금액'],
      ['얼마나 살 수 있나요?', '거주 기간'],
      ['언제 무엇을 하나요?', '일정'],
      ['무엇을 준비하나요?', '서류'],
      ['놓치면 안 되는 것', '주의할 점'],
    ],
  );
});

test('섹션이 없는 묶음은 뺀다', () => {
  const { groups, contact } = questionGroups([section('schedule', text('일정'))]);
  assert.deepEqual(
    groups.map(({ id }) => id),
    [QuestionId.WHEN],
  );
  assert.equal(contact, null);
  assert.deepEqual(questionGroups([]), { groups: [], contact: null });
  assert.deepEqual(questionGroups([section('contact', text('전화'))]).groups, []);
});

test('유의사항만 있어도 주의 묶음을 만든다', () => {
  const group = groupOf([section('notes', text('유의'))], QuestionId.PITFALLS);
  assert.deepEqual(group.pitfalls, []);
  assert.deepEqual(group.shown, []);
  assert.deepEqual(partIds(group.folded), ['notes']);
});

test('거주 기간은 첫 블록만 보여준다', () => {
  const [first, second] = [text('2년마다 갱신'), text('할증')];
  const group = groupOf([section('residencePeriod', first, second)], QuestionId.STAY);
  assert.deepEqual(group.shown[0].blocks, [first]);
  assert.deepEqual(group.folded[0].blocks, [second]);
  assert.deepEqual(groupOf([section('residencePeriod', first)], QuestionId.STAY).folded, []);
});

test('서류는 첫 표까지 보여주고, 표가 없으면 모두 보여준다', () => {
  const blocks = [text('안내'), table('공통'), table('해당자')];
  const group = groupOf([section('documents', ...blocks)], QuestionId.PREPARE);
  assert.deepEqual(group.shown[0].blocks, blocks.slice(0, 2));
  assert.deepEqual(group.folded[0].blocks, blocks.slice(2));

  const plain = [text('안내'), list('등본'), text('기한')];
  const whole = groupOf([section('documents', ...plain)], QuestionId.PREPARE);
  assert.deepEqual(whole.shown[0].blocks, plain);
  assert.deepEqual(whole.folded, []);
});

test('주의 사항은 앞 3개를 머리말과 나눠 보여주고 나머지는 원문 그대로 접는다', () => {
  const group = groupOf(
    [
      section(
        'pitfalls',
        text('꼭 읽어 주세요'),
        list('[자격] 1세대 1주택만 신청', '중복 신청은 무효'),
        list('[서류] 기한 안에 제출', '[계약] 포기하면 불이익'),
      ),
    ],
    QuestionId.PITFALLS,
  );
  assert.deepEqual(group.pitfalls, [
    { tag: '자격', text: '1세대 1주택만 신청' },
    { tag: null, text: '중복 신청은 무효' },
    { tag: '서류', text: '기한 안에 제출' },
  ]);
  assert.deepEqual(group.folded[0].blocks, [
    text('꼭 읽어 주세요'),
    list('[계약] 포기하면 불이익'),
  ]);
});

test('주의 사항이 2개뿐이면 접는 것이 없다', () => {
  const group = groupOf([section('pitfalls', list('하나', '둘'))], QuestionId.PITFALLS);
  assert.equal(group.pitfalls.length, 2);
  assert.deepEqual(partIds(group.shown), ['pitfalls']);
  assert.deepEqual(group.folded, []);
});

test('목록이 없는 주의 사항은 접는 쪽에만 둔다', () => {
  const group = groupOf([section('pitfalls', text('문장'))], QuestionId.PITFALLS);
  assert.deepEqual(group.pitfalls, []);
  assert.deepEqual(group.shown, []);
  assert.deepEqual(partIds(group.folded), ['pitfalls']);
});

test('섹션과 다른 쪽에서 온 주의 사항은 그 근거를 남긴다', () => {
  const other = { documentHash: 'notice', page: 9 };
  const group = groupOf(
    [
      section(
        'pitfalls',
        { ...list('하나'), source: other },
        { ...list('둘'), source: { ...source } },
      ),
    ],
    QuestionId.PITFALLS,
  );
  assert.deepEqual(group.pitfalls, [
    { tag: null, text: '하나', source: other },
    { tag: null, text: '둘' },
  ]);
});

test('섹션이 없어도 보여줄 요건이나 금액이 있으면 제자리에 빈 묶음을 넣는다', () => {
  const { groups } = questionGroups([section('schedule', text('일정'))]);
  const ids = (extras) => withFactGroups(groups, extras).map(({ id }) => id);
  assert.deepEqual(ids({ who: true, home: true }), [
    QuestionId.WHO,
    QuestionId.HOME,
    QuestionId.WHEN,
  ]);
  assert.deepEqual(ids({ who: false, home: true }), [QuestionId.HOME, QuestionId.WHEN]);
  assert.deepEqual(withFactGroups(groups, { who: false, home: false }), groups);
});

test('이미 있는 묶음은 그대로 둔다', () => {
  const { groups } = questionGroups([
    section('units', text('호수')),
    section('eligibility', text('자격')),
  ]);
  assert.deepEqual(withFactGroups(groups, { who: true, home: true }), groups);
});

const selected = (sections, selection, title = null) =>
  withHomeSelection(questionGroups(sections).groups, selection, title);

test('집을 직접 구하는 공고는 집 묶음의 제목과 탭을 바꾼다', () => {
  const sections = [section('units', table('호수')), section('schedule', text('일정'))];
  const groups = selected(sections, 'findOwn', '얼마나 지원받나요?');
  assert.deepEqual(
    groups.map(({ title, tab }) => [title, tab]),
    [
      ['얼마나 지원받나요?', '지원금'],
      ['언제 무엇을 하나요?', '일정'],
    ],
  );
  assert.deepEqual(partIds(groups[0].folded), ['units']);
});

test('선정된 뒤에 집이 정해지는 공고는 호수 표를 펼쳐 두고 나머지는 접는다', () => {
  // rent-21605
  const sections = [
    section('overview', text('개요')),
    section('units', text('설명'), table('지역별 호수'), table('둘째 표')),
    section('costs', text('비용')),
  ];
  const [home] = selected(sections, 'assignedLater');
  assert.equal(home.title, '어떤 집이고, 얼마인가요?');
  assert.deepEqual(
    home.shown.map(({ section: { id }, blocks }) => [id, blocks]),
    [['units', [table('지역별 호수')]]],
  );
  assert.deepEqual(
    home.folded.map(({ section: { id }, blocks }) => [id, blocks]),
    [
      ['overview', [text('개요')]],
      ['units', [text('설명'), table('둘째 표')]],
      ['costs', [text('비용')]],
    ],
  );
  // 표만 있으면 접을 것이 남지 않는다.
  const [only] = selected([section('units', table('호수'))], 'assignedLater');
  assert.deepEqual([partIds(only.shown), only.folded], [['units'], []]);
});

test('호수 표가 없거나 집이 적힌 공고면 묶음을 그대로 둔다', () => {
  const sections = [section('units', text('설명')), section('costs', table('비용'))];
  const { groups } = questionGroups(sections);
  assert.deepEqual(selected(sections, 'assignedLater'), groups);
  const listed = [section('units', table('호수'))];
  for (const selection of ['listed', null])
    assert.deepEqual(selected(listed, selection), questionGroups(listed).groups);
});
