import type { HousingArticle } from '../model/articles.ts';

const escapes: Record<string, string> = {
  '&': '&amp;',
  '<': '&lt;',
  '>': '&gt;',
  '"': '&quot;',
  "'": '&apos;',
};
const escapeXml = (text: string) => text.replace(/[&<>"']/g, (char) => escapes[char]);

const element = (name: string, text: string) => `<${name}>${escapeXml(text)}</${name}>`;

/** 게시한 해설 글의 RSS 2.0. 최근에 게시한 글이 먼저 나온다. */
export function articleFeed(
  articles: HousingArticle[],
  channel: {
    title: string;
    description: string;
    /** 글 목록의 전체 주소 */
    url: string;
    feedUrl: string;
    articleUrl: (slug: string) => string;
  },
) {
  const items = articles
    .flatMap(({ publishedOn, ...article }) => (publishedOn ? [{ ...article, publishedOn }] : []))
    .toSorted((a, b) => b.publishedOn.localeCompare(a.publishedOn))
    .map(({ slug, title, summary, publishedOn }) => {
      const url = channel.articleUrl(slug);
      return [
        '<item>',
        element('title', title),
        element('link', url),
        element('guid', url),
        element('description', summary),
        element('pubDate', new Date(`${publishedOn}T00:00:00+09:00`).toUTCString()),
        '</item>',
      ].join('');
    });
  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">',
    '<channel>',
    element('title', channel.title),
    element('link', channel.url),
    element('description', channel.description),
    element('language', 'ko'),
    `<atom:link href="${escapeXml(channel.feedUrl)}" rel="self" type="application/rss+xml"/>`,
    ...items,
    '</channel>',
    '</rss>',
  ].join('\n');
}
