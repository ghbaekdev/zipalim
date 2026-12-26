import assert from 'node:assert/strict';
import test from 'node:test';

import { ArticleGroup, housingArticles } from '../model/articles.ts';
import { findArticle, recentArticles, visibleArticles } from './listArticles.ts';

const article = (slug, publishedOn) => ({ slug, publishedOn });
const articles = [
  article('old', '2026-12-28'),
  article('draft', null),
  article('new', '2027-01-03'),
];
const slugs = (list) => list.map(({ slug }) => slug);

test('every article has its own address and belongs to a group', () => {
  assert.equal(housingArticles.length, 15);
  assert.equal(new Set(slugs(housingArticles)).size, 15);
  for (const group of Object.values(ArticleGroup))
    assert.ok(housingArticles.some((item) => item.group === group));
});

test('a published article says when it was checked', () => {
  for (const { slug, publishedOn, checkedOn } of housingArticles)
    assert.ok(!publishedOn || checkedOn, slug);
});

test('drafts appear only when asked for', () => {
  assert.deepEqual(slugs(visibleArticles(false, articles)), ['old', 'new']);
  assert.deepEqual(slugs(visibleArticles(true, articles)), ['old', 'draft', 'new']);
  assert.equal(findArticle('draft', false, articles), null);
  assert.equal(findArticle('draft', true, articles)?.slug, 'draft');
  assert.equal(findArticle('missing', true, articles), null);
});

test('recent articles are the newest published ones', () => {
  assert.deepEqual(slugs(recentArticles(3, articles)), ['new', 'old']);
  assert.deepEqual(slugs(recentArticles(1, articles)), ['new']);
});
