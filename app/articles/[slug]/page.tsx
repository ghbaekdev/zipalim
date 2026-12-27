import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import type { ReactNode } from 'react';

import AssetsAndCarsArticle from '@/views/housing-articles/ui/AssetsAndCarsArticle';
import DepositAndRentArticle from '@/views/housing-articles/ui/DepositAndRentArticle';
import DocumentsAndMistakesArticle from '@/views/housing-articles/ui/DocumentsAndMistakesArticle';
import HappyHousingArticle from '@/views/housing-articles/ui/HappyHousingArticle';
import HomelessHouseholdArticle from '@/views/housing-articles/ui/HomelessHouseholdArticle';
import IncomeLimitsArticle from '@/views/housing-articles/ui/IncomeLimitsArticle';
import LongTermJeonseArticle from '@/views/housing-articles/ui/LongTermJeonseArticle';
import PrivateSaleArticle from '@/views/housing-articles/ui/PrivateSaleArticle';
import PublicRentalArticle from '@/views/housing-articles/ui/PublicRentalArticle';
import PublicSaleArticle from '@/views/housing-articles/ui/PublicSaleArticle';
import PurchasedRentalArticle from '@/views/housing-articles/ui/PurchasedRentalArticle';
import ResidencePeriodArticle from '@/views/housing-articles/ui/ResidencePeriodArticle';
import SpecialSupplyArticle from '@/views/housing-articles/ui/SpecialSupplyArticle';
import WaitingListArticle from '@/views/housing-articles/ui/WaitingListArticle';
import YouthSafeHousingArticle from '@/views/housing-articles/ui/YouthSafeHousingArticle';

import { findArticle, visibleArticles } from '@/entities/housing-articles/lib/listArticles';
import { showDrafts } from '@/entities/housing-articles/lib/showDrafts';
import { housingArticles } from '@/entities/housing-articles/model/articles';
import type { HousingArticle } from '@/entities/housing-articles/model/articles';
import { HousingKindGroup } from '@/entities/housing-notices/lib/housingKindGroup';

import JsonLd from '@/shared/ui/JsonLd';

import { articleJsonLd, articlePath, pageMetadata } from '../../_lib/seo';
import { costNotices, incomeNotices } from '../_lib/articleNotices';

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
    `${article.summary}. 실제 공고문으로 확인해 설명합니다.`,
  );
}

export default async function Page({ params }: PageProps<'/articles/[slug]'>) {
  const { slug } = await params;
  const article = findArticle(slug, showDrafts);
  if (!article) notFound();
  const jsonLd = articleJsonLd(article);
  return (
    <>
      {jsonLd && <JsonLd data={jsonLd} />}
      {await articleBody(article)}
    </>
  );
}

async function articleBody(article: HousingArticle): Promise<ReactNode> {
  const props = { article, related: relatedArticles(article) };
  switch (article.slug) {
    case 'income-limits':
      return <IncomeLimitsArticle {...props} notices={await incomeNotices()} />;
    case 'homeless-household':
      return <HomelessHouseholdArticle {...props} />;
    case 'special-supply': {
      const groups = [HousingKindGroup.PUBLIC_SALE, HousingKindGroup.PRIVATE_SALE];
      return <SpecialSupplyArticle {...props} notices={await incomeNotices(groups)} />;
    }
    case 'happy-housing':
      return (
        <HappyHousingArticle {...props} notices={await costNotices([HousingKindGroup.HAPPY])} />
      );
    case 'purchased-rental':
      return (
        <PurchasedRentalArticle
          {...props}
          notices={await costNotices([HousingKindGroup.PURCHASED])}
        />
      );
    case 'assets-and-cars':
      return <AssetsAndCarsArticle {...props} />;
    case 'deposit-and-rent':
      return <DepositAndRentArticle {...props} />;
    case 'waiting-list':
      return <WaitingListArticle {...props} />;
    case 'long-term-jeonse':
      return <LongTermJeonseArticle {...props} />;
    case 'public-sale':
      return <PublicSaleArticle {...props} />;
    case 'youth-safe-housing':
      return (
        <YouthSafeHousingArticle
          {...props}
          notices={await costNotices([HousingKindGroup.YOUTH_SAFE])}
        />
      );
    case 'residence-period':
      return <ResidencePeriodArticle {...props} />;
    case 'documents-and-mistakes':
      return <DocumentsAndMistakesArticle {...props} />;
    case 'public-rental':
      return <PublicRentalArticle {...props} />;
    case 'private-sale':
      return (
        <PrivateSaleArticle
          {...props}
          notices={await incomeNotices([HousingKindGroup.PRIVATE_SALE])}
        />
      );
    default:
      // 제목만 정하고 아직 쓰지 않은 글
      notFound();
  }
}

/** 같은 묶음의 글을 먼저 권한다. */
function relatedArticles(article: HousingArticle) {
  return visibleArticles(showDrafts)
    .filter((other) => other.slug !== article.slug)
    .toSorted((a, b) => Number(b.group === article.group) - Number(a.group === article.group))
    .slice(0, RELATED_COUNT);
}
