import assert from 'node:assert/strict';
import test from 'node:test';

import { housingSourceLink } from './housingSourceLink.ts';

const documents = [
  { documentHash: 'a', main: true, title: '공고', url: 'https://x/a.pdf' },
  { documentHash: 'b', main: false, title: '주택 목록', url: 'https://x/b.xlsx' },
];

test('PDF는 쪽, 엑셀은 시트를 가리킨다', () => {
  assert.deepEqual(housingSourceLink({ documentHash: 'a', page: 4 }, documents), {
    href: 'https://x/a.pdf#page=4',
    label: '원문 p.4',
    shortLabel: 'p.4',
    name: '원문 p.4 열기',
    title: undefined,
  });
  assert.deepEqual(housingSourceLink({ documentHash: 'b', sheet: '목록' }, documents), {
    href: 'https://x/b.xlsx',
    label: '별첨 목록',
    shortLabel: '별첨 목록',
    name: '별첨 목록 시트 열기',
    title: '주택 목록',
  });
});

test('별첨의 쪽은 짧은 이름에서도 공고문의 쪽과 구분한다', () => {
  const link = housingSourceLink({ documentHash: 'b', page: 2 }, documents);
  assert.equal(link.shortLabel, '별첨 p.2');
  assert.equal(link.name, '별첨 p.2 열기');
});

test('모르는 문서는 링크를 만들지 않는다', () => {
  assert.equal(housingSourceLink({ documentHash: 'c', page: 1 }, documents), null);
});
