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
    title: undefined,
  });
  assert.deepEqual(housingSourceLink({ documentHash: 'b', sheet: '목록' }, documents), {
    href: 'https://x/b.xlsx',
    label: '별첨 목록',
    title: '주택 목록',
  });
});

test('모르는 문서는 링크를 만들지 않는다', () => {
  assert.equal(housingSourceLink({ documentHash: 'c', page: 1 }, documents), null);
});
