import type { HousingArticle } from '../model/articles.ts';
import { housingArticles } from '../model/articles.ts';

/** 화면에 내는 글. 게시하지 않은 글은 `includeDrafts`일 때만 넣는다. */
export function visibleArticles(includeDrafts: boolean, articles = housingArticles) {
  return articles.filter(({ publishedOn }) => includeDrafts || publishedOn !== null);
}

export function findArticle(
  slug: string,
  includeDrafts: boolean,
  articles = housingArticles,
): HousingArticle | null {
  return visibleArticles(includeDrafts, articles).find((article) => article.slug === slug) ?? null;
}

/** 최근에 게시한 글 */
export function recentArticles(count: number, articles = housingArticles) {
  return visibleArticles(false, articles)
    .toSorted((a, b) => (b.publishedOn ?? '').localeCompare(a.publishedOn ?? ''))
    .slice(0, count);
}
