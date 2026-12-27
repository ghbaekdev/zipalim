import assert from 'node:assert/strict';
import test from 'node:test';

import { articleFeed } from './articleFeed.ts';

const article = (slug, publishedOn, title = slug) => ({
  slug,
  title,
  summary: '요약',
  publishedOn,
});
const feed = (articles) =>
  articleFeed(articles, {
    title: '청약 해설',
    description: '설명',
    url: 'https://example.com/articles',
    feedUrl: 'https://example.com/rss.xml',
    articleUrl: (slug) => `https://example.com/articles/${slug}`,
  });

test('the feed lists published articles, newest first', () => {
  const xml = feed([
    article('old', '2026-12-27'),
    article('draft', null),
    article('new', '2027-01-03'),
  ]);
  assert.deepEqual(
    [...xml.matchAll(/<guid>([^<]+)/g)].map(([, url]) => url),
    ['https://example.com/articles/new', 'https://example.com/articles/old'],
  );
});

test('the publish date is midnight in Korea', () => {
  assert.match(
    feed([article('a', '2026-12-27')]),
    /<pubDate>Sat, 26 Dec 2026 15:00:00 GMT<\/pubDate>/,
  );
});

test('markup in a title is escaped', () => {
  assert.match(feed([article('a', '2026-12-27', 'A & <B>')]), /<title>A &amp; &lt;B&gt;<\/title>/);
});
