import assert from 'node:assert/strict';
import test from 'node:test';

import { HousingSectionId } from '../../../entities/housing-notices/model/housingDetail.ts';
import { recruitRegions } from './homeSelectionNote.ts';
import {
  openRecruitTable,
  questionGroups,
  QuestionId,
  withFactGroups,
  withHomeSelection,
} from './questionGroups.ts';
import { recruitNotices } from './recruitNotices.fixture.mjs';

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

test('바꿀 제목이 없으면 지원금 탭으로도 바꾸지 않는다', () => {
  const sections = [section('units', table('호수'))];
  assert.deepEqual(selected(sections, 'findOwn'), questionGroups(sections).groups);
});

const partsOf = (parts) => parts.map(({ section: { id }, blocks }) => [id, blocks]);
const recruitHome = (sections, regions = [], selection = 'assignedLater') =>
  openRecruitTable(selected(sections, selection), recruitRegions(regions))[0];

test('선정된 뒤에 집이 정해지는 공고는 지역별 호수 표를 펼쳐 두고 나머지는 접는다', () => {
  for (const [slug, caption] of [
    ['rent-21604', '모집지역 및 모집세대수'],
    ['rent-21605', '모집지역 및 모집세대수'],
    ['gh-65404', '모집지역 및 모집 세대수'],
  ]) {
    const { sections, regions } = recruitNotices[slug];
    const home = recruitHome(sections, regions);
    const [overview, units] = sections;
    const shown = overview.blocks.find((block) => block.caption === caption);
    assert.equal(home.title, '어떤 집이고, 얼마인가요?');
    assert.deepEqual(partsOf(home.shown), [['overview', [shown]]], slug);
    // 표를 빼고 남은 내용은 순서대로 한 번씩만 있다.
    assert.deepEqual(
      partsOf(home.folded),
      [
        ['overview', overview.blocks.filter((block) => block !== shown)],
        ['units', units.blocks],
      ],
      slug,
    );
  }
});

test('지역별 표가 units에 있으면 그 표를 펼친다', () => {
  const { sections, regions } = recruitNotices['rent-21605'];
  const [overview, units] = sections;
  const listsOnly = { ...overview, blocks: overview.blocks.filter(({ type }) => type === 'list') };
  const home = recruitHome([listsOnly, units], regions);
  assert.deepEqual(partsOf(home.shown), [['units', [units.blocks[0]]]]);
});

test('두 낱말로 된 시군구도 줄에서 찾는다', () => {
  const sigungus = ['수원시 권선구', '수원시 영통구'];
  const byRegion = { ...table('지역별'), rows: sigungus.map((name) => [name, '10']) };
  const home = recruitHome(
    [section('overview', byRegion), section('units', table('유형별'))],
    sigungus.map((sigungu) => ({ sido: '경기도', sigungu })),
  );
  assert.deepEqual(partIds(home.shown), ['overview']);
});

test('모집 지역을 줄마다 적은 표가 없으면 units의 첫 표를 펼친다', () => {
  const first = table('유형별 호수');
  const regions = ['서구', '중구'].map((sigungu) => ({ sido: '인천광역시', sigungu }));
  const tableOf = (...rows) => ({ ...table('다른 표'), rows });
  for (const other of [
    // '강서구'는 '서구'가 아니다.
    tableOf(['강서구', '10'], ['중구', '20']),
    // 한 칸에 몰아 적은 것은 지역별 호수가 아니다.
    tableOf(['서구, 중구', '30']),
    // 일부 지역만 있다.
    tableOf(['서구', '10']),
  ]) {
    const sections = [section('overview', other), section('units', text('설명'), first)];
    const home = recruitHome(sections, regions);
    assert.deepEqual(partsOf(home.shown), [['units', [first]]]);
    assert.deepEqual(partsOf(home.folded), [
      ['overview', [other]],
      ['units', [text('설명')]],
    ]);
  }
  // 표만 있으면 접을 것이 남지 않는다.
  const only = recruitHome([section('units', first)], regions);
  assert.deepEqual([partIds(only.shown), only.folded], [['units'], []]);
  // 시도만 적은 공고
  assert.deepEqual(
    partIds(recruitHome([section('units', first)], [{ sido: '서울특별시', sigungu: null }]).shown),
    ['units'],
  );
});

test('표가 없거나 집이 적힌 공고면 접힌 그대로 둔다', () => {
  const none = recruitHome([section('units', text('설명')), section('costs', table('비용'))]);
  assert.deepEqual([none.shown, partIds(none.folded)], [[], ['units', 'costs']]);
  const { sections, regions } = recruitNotices['rent-21604'];
  for (const selection of ['listed', null])
    assert.deepEqual(recruitHome(sections, regions, selection), questionGroups(sections).groups[0]);
});
