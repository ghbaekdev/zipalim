import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

import { internalTerms, withoutInternalTerms } from './internalTerms.ts';

test('finds schema names and null, true, false in real sentences', () => {
  for (const [text, terms] of [
    [
      'locations의 공급대상별 count를 나누어 적을 수 없어 null로 두었어요.',
      ['locations', 'count', 'null'],
    ],
    ['facts.ageRange의 min·max를 null로 뒀어요.', ['facts.ageRange', 'null']],
    ['신청 마감일이 없어 application.closesAt을 비웠어요.', ['application.closesAt']],
    ['facts의 exclusiveAreaM2를 비웠어요.', ['facts', 'exclusiveAreaM2']],
    ['subscriptionAccount를 required=false로 두었어요.', ['subscriptionAccount', 'false']],
    [
      '전환 한도 비율(maxRentShare/maxDepositShare)은 적지 않았어요.',
      ['maxRentShare', 'maxDepositShare'],
    ],
    ['units·costs 섹션은 묶음 표로 정리했어요.', ['units', 'costs']],
    ['facts의 income·assets에는 기본 기준만 넣었어요.', ['facts', 'income', 'assets']],
    ['공고문에 없어 locations[0].units에 적었어요.', ['locations[0].units']],
    ['자세한 내용은 brief.', ['brief']],
    ['모집 호수는 NULL, 금액은 Null이에요.', ['NULL', 'Null']],
  ])
    assert.deepEqual(internalTerms(text), terms, text);
});

test('names each term once', () => {
  assert.deepEqual(internalTerms('null이라 null로 두었어요.'), ['null']);
});

test('leaves ordinary sentences, building names and addresses alone', () => {
  for (const text of [
    '주택형별 평면도는 이 PDF에서는 확인하지 못했어요.',
    '서류는 jpg, png, pdf 중 하나로 적혀 있어 확정하지 못했어요.',
    'THE STUDIO 163에서 1호를 모집해요.',
    '36TYPE과 59A, 59AL, type 84B를 모집해요.',
    'https://apply.lh.or.kr/units/notes',
    'https://한글주소.kr/units/notes에서 확인해 주세요.',
    '(apply.lh.or.kr/units?count=1)에서 접수해요.',
    'www.notes.co.kr에서 접수해요.',
    'income@lh.or.kr이나 notes.units@naver.com으로 보내 주세요.',
    'units.pdf와 notes.xlsx를 확인해 주세요.',
    'min, max, name, title, page, label, source, text',
    'accounts, discount, unitsA, my-units, count2, Facts, INCOME',
    '',
  ])
    assert.deepEqual(internalTerms(text), [], text);
});

test('drops only the sentences with a schema name', () => {
  const plain = '주택형별 평면도는 이 PDF에서는 확인하지 못했어요.';
  assert.deepEqual(withoutInternalTerms([plain, 'count를 null로 뒀어요.']), [plain]);
  assert.deepEqual(withoutInternalTerms(['count를 null로 뒀어요.']), []);
});

test('knows every field and section name of the schema', () => {
  const schema = readFileSync(new URL('../model/housingDetail.ts', import.meta.url), 'utf8')
    .replace(/\/\*[\s\S]*?\*\/|\/\/.*/g, '')
    .replace(/'[^'\n]*[가-힣][^'\n]*'/g, '');
  const names = [
    ...schema.matchAll(/\b([a-z]\w*)\??:/g),
    ...schema.matchAll(/^ {2}[A-Z_]+: '(\w+)'/gm),
  ].map(([, name]) => name);
  assert.ok(names.length > 100);
  // 혼자서는 잡지 않는 이름도 점으로 이으면 잡는다.
  for (const name of names)
    assert.deepEqual(internalTerms(`page.${name}에 적었어요.`), [`page.${name}`]);
});
