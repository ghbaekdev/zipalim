import assert from 'node:assert/strict';
import test from 'node:test';

import { noticeSourceLinks } from './noticeSourceLinks.ts';

const labels = (notice) => noticeSourceLinks(notice).map(({ label }) => label);

test('links from different places have different names', () => {
  const notice = {
    slug: 'sh-315784',
    officialUrl: 'https://sh/315784',
    aliases: [
      { slug: 'soco-6946', officialUrl: 'https://soco/6946' },
      { slug: 'sh-315688', officialUrl: 'https://sh/315688' },
      { slug: 'rent-1', officialUrl: 'https://myhome/1' },
      { slug: 'gh-apply-1', officialUrl: 'https://gh/1' },
    ],
  };
  assert.deepEqual(labels(notice), [
    '청년안심주택 공고',
    '이전에 올라온 공고',
    '마이홈 공고',
    '연결된 기관 공고',
  ]);
});

test('links that would share a name are numbered', () => {
  const notice = {
    slug: 'lh-3',
    officialUrl: 'https://lh/3',
    aliases: [
      { slug: 'lh-1', officialUrl: 'https://lh/1' },
      { slug: 'lh-2', officialUrl: 'https://lh/2' },
    ],
  };
  assert.deepEqual(labels(notice), ['이전에 올라온 공고 1', '이전에 올라온 공고 2']);
});

test('leaves out the main address, repeats and missing addresses', () => {
  const notice = {
    slug: 'sh-2',
    officialUrl: 'https://sh/2',
    aliases: [
      { slug: 'sh-1', officialUrl: 'https://sh/2' },
      { slug: 'rent-1', officialUrl: 'https://myhome/1' },
      { slug: 'rent-2', officialUrl: 'https://myhome/1' },
      { slug: 'soco-1', officialUrl: null },
    ],
  };
  assert.deepEqual(noticeSourceLinks(notice), [{ url: 'https://myhome/1', label: '마이홈 공고' }]);
  assert.deepEqual(noticeSourceLinks({ slug: 'sh-2', officialUrl: null }), []);
});
