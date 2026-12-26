import type { Metadata } from 'next';
import { notFound } from 'next/navigation';

import IncomeLimitsArticle from '@/views/housing-articles/ui/IncomeLimitsArticle';

import { findArticle, visibleArticles } from '@/entities/housing-articles/lib/listArticles';
import { housingArticles } from '@/entities/housing-articles/model/articles';

import JsonLd from '@/shared/ui/JsonLd';

import { articleJsonLd, articlePath, pageMetadata } from '../../_lib/seo';
import { incomeNotices } from '../_lib/incomeNotices';
import { showDrafts } from '../_lib/showDrafts';

const RELATED_COUNT = 3;

export function generateStaticParams() {
  return housingArticles.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({
  params,
}: PageProps<'/articles/[slug]'>): Promise<Metadata> {
  const { slug } = await params;
  const article = findArticle(slug, showDrafts);
  if (!article) notFound();
  return pageMetadata(
    articlePath(slug),
    article.title,
    `${article.summary}. 실제 공고 금액으로 설명합니다.`,
  );
}

export default async function Page({ params }: PageProps<'/articles/[slug]'>) {
  const { slug } = await params;
  const article = findArticle(slug, showDrafts);
  if (!article) notFound();
  // 같은 묶음의 글을 먼저 권한다.
  const related = visibleArticles(showDrafts)
    .filter((other) => other.slug !== slug)
    .toSorted((a, b) => Number(b.group === article.group) - Number(a.group === article.group))
    .slice(0, RELATED_COUNT);
  const jsonLd = articleJsonLd(article);

  switch (slug) {
    case 'income-limits':
      return (
        <>
          {jsonLd && <JsonLd data={jsonLd} />}
          <IncomeLimitsArticle
            article={article}
            notices={await incomeNotices()}
            related={related}
          />
        </>
      );
    default:
      // 제목만 정하고 아직 쓰지 않은 글
      notFound();
  }
}
