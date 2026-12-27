import { articleFeed } from '@/entities/housing-articles/lib/articleFeed';
import { visibleArticles } from '@/entities/housing-articles/lib/listArticles';

import { articlePath, feedPath, siteName, siteOrigin } from '../_lib/seo';

/** 네이버 서치어드바이저에 제출하는 해설 글 RSS */
export function GET() {
  if (!siteOrigin) return new Response(null, { status: 404 });
  const absolute = (path: string) => new URL(path, siteOrigin).href;
  const xml = articleFeed(visibleArticles(false), {
    title: `${siteName} 청약 해설`,
    description: '공고를 읽다가 막히는 말을 실제 공고 금액으로 풀어 설명해요.',
    url: absolute('/articles'),
    feedUrl: absolute(feedPath),
    articleUrl: (slug) => absolute(articlePath(slug)),
  });
  return new Response(xml, { headers: { 'Content-Type': 'application/rss+xml; charset=utf-8' } });
}
