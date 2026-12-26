import { notFound } from 'next/navigation';

import ArticleListView from '@/views/housing-articles/ui/ArticleListView';

import { visibleArticles } from '@/entities/housing-articles/lib/listArticles';
import { showDrafts } from '@/entities/housing-articles/lib/showDrafts';

import { pageMetadata } from '../_lib/seo';

export const metadata = pageMetadata(
  '/articles',
  '청약 해설',
  '신혼부부 소득 기준, 특별공급, 행복주택과 매입임대처럼 공고를 읽다가 막히는 내용을 실제 공고 금액으로 설명합니다.',
);

export default function Page() {
  const articles = visibleArticles(showDrafts);
  if (!articles.length) notFound();
  return <ArticleListView articles={articles} />;
}
