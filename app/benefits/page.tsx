import regions from '@/data/regions.json';
import { Suspense } from 'react';

import BenefitsCatalog from '@/views/benefits/ui/BenefitsCatalog';
import BenefitsView from '@/views/benefits/ui/BenefitsView';

import { getBenefits } from '@/entities/benefits/api/getBenefits';
import { toBenefitSummary } from '@/entities/benefits/lib/toBenefitSummary';

import { parseSearchQuery } from '@/shared/lib/parseSearchQuery';
import LoadingSkeleton from '@/shared/ui/LoadingSkeleton';

import { pageMetadata } from '../_lib/seo';

export const metadata = pageMetadata(
  '/benefits',
  '청년·신혼부부 지원 혜택',
  '청년과 신혼부부가 받을 수 있는 주거·생활비 지원을 정부와 지자체별로 찾아보세요.',
);

export default function Page({ searchParams }: PageProps<'/benefits'>) {
  return (
    <BenefitsView>
      <Suspense
        fallback={<LoadingSkeleton variant="catalog" label="지원 혜택 목록을 불러오는 중이에요." />}
      >
        <BenefitsContent searchParams={searchParams} />
      </Suspense>
    </BenefitsView>
  );
}

async function BenefitsContent({ searchParams }: Pick<PageProps<'/benefits'>, 'searchParams'>) {
  const [benefits, params] = await Promise.all([getBenefits(), searchParams]);
  return (
    <BenefitsCatalog
      benefits={benefits.map(toBenefitSummary)}
      regions={regions}
      query={parseSearchQuery(params.q)}
    />
  );
}
