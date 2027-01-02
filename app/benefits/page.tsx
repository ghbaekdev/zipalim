import regions from '@/data/regions.json';
import { cacheLife } from 'next/cache';
import { Suspense } from 'react';

import BenefitsCatalog from '@/views/benefits/ui/BenefitsCatalog';
import BenefitsCatalogLoading from '@/views/benefits/ui/BenefitsCatalogLoading';
import BenefitsView from '@/views/benefits/ui/BenefitsView';

import { filterBenefits } from '@/features/benefit-filters/lib/filterBenefits';
import { MarriageFilter } from '@/features/benefit-filters/model/types';

import { getBenefits } from '@/entities/benefits/api/getBenefits';
import { toBenefitSummary } from '@/entities/benefits/lib/toBenefitSummary';

import { LIST_PREVIEW_ROWS } from '@/shared/lib/listPreview';
import { parseSearchQuery } from '@/shared/lib/parseSearchQuery';

import { requestTime } from '../_lib/requestTime';
import { pageMetadata } from '../_lib/seo';

export const metadata = pageMetadata(
  '/benefits',
  '청년·신혼부부 지원 혜택',
  '청년과 신혼부부가 받을 수 있는 주거·생활비 지원을 정부와 지자체별로 찾아보세요.',
);

export default async function Page({ searchParams }: PageProps<'/benefits'>) {
  return (
    <BenefitsView>
      <Suspense fallback={<BenefitsCatalogLoading preview={await previewBenefits()} />}>
        <BenefitsContent searchParams={searchParams} />
      </Suspense>
    </BenefitsView>
  );
}

/** 필터를 고르지 않은 목록의 앞부분. 미리 렌더링한 화면에 들어가며, 못 불러와도 빌드는 이어 간다. */
async function previewBenefits() {
  'use cache';
  const benefits = await getBenefits().catch(() => null);
  if (!benefits?.length) {
    cacheLife('listPreview');
    return null;
  }
  cacheLife('days');
  const { shown } = filterBenefits(
    benefits.map(toBenefitSummary),
    {
      audience: null,
      sido: '',
      sigungu: '',
      status: MarriageFilter.ANY,
      years: '',
      age: '',
      ownsHome: false,
      includeBroad: true,
      hideStale: true,
      categories: new Set(),
    },
    '',
  );
  return { benefits: shown.slice(0, LIST_PREVIEW_ROWS), total: shown.length };
}

async function BenefitsContent({ searchParams }: Pick<PageProps<'/benefits'>, 'searchParams'>) {
  // 요청을 기다리지 않고 읽으면 Next.js가 같은 목록을 HTML에 한 번 더 넣는다.
  await requestTime();
  const [benefits, params] = await Promise.all([getBenefits(), searchParams]);
  return (
    <BenefitsCatalog
      benefits={benefits.map(toBenefitSummary)}
      regions={regions}
      query={parseSearchQuery(params.q)}
    />
  );
}
