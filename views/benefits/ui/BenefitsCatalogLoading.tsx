import { benefitAudienceBadge } from '@/widgets/benefit-results/lib/benefitAudienceBadge';
import BenefitOverview from '@/widgets/benefit-results/ui/BenefitOverview';

import { benefitViewKeys } from '@/features/benefit-filters/lib/benefitSearchParams';

import type { BenefitSummary } from '@/entities/benefits/model/types';

import { cn } from '@/shared/lib/cn';
import ListPreviewSwitch from '@/shared/ui/ListPreviewSwitch';
import LoadingSkeleton from '@/shared/ui/LoadingSkeleton';
import SectionCard from '@/shared/ui/SectionCard';
import Skeleton from '@/shared/ui/Skeleton';

const FIELD = 'bg-hub-filter-surface rounded-xl';

type Props = {
  /** 첫 HTML에 넣을 혜택. 불러오지 못했거나 없으면 null이고, 그때는 스켈레톤을 그린다. */
  preview: { benefits: BenefitSummary[]; total: number } | null;
};

/** 주소의 검색어를 읽는 동안 보여준다. 검색 로봇이 받는 첫 HTML에도 혜택이 있게 한다. */
export default function BenefitsCatalogLoading({ preview }: Props) {
  const listCard = (
    <div className="hub-card px-5 pt-5 pb-2 sm:px-3 sm:pt-6 sm:pb-3">
      <LoadingSkeleton label="지원 혜택 목록을 불러오는 중이에요." rows={5} className="sm:px-5" />
    </div>
  );

  return (
    // BenefitsCatalog와 같은 틀: 좁은 화면은 검색과 필터가 한 카드, 넓은 화면은 카드 셋
    <div className="grid min-w-0 items-start gap-3 sm:gap-4 lg:grid-cols-[18.5rem_minmax(0,1fr)]">
      <div
        aria-hidden="true"
        className="max-lg:hub-card grid gap-4 max-lg:p-4 sm:max-lg:px-8 sm:max-lg:py-6 lg:contents"
      >
        <div className="lg:hub-card lg:col-span-2 lg:px-6 lg:py-5">
          <Skeleton className={cn(FIELD, 'h-12')} />
        </div>
        <div className="lg:hub-card grid min-w-0 gap-4 lg:p-6">
          <div className="grid gap-2">
            <Skeleton className="h-5 w-8" />
            <div className="grid grid-cols-3 gap-2">
              {[0, 1, 2].map((index) => (
                <Skeleton key={index} className={cn(FIELD, 'h-12')} />
              ))}
            </div>
          </div>
          <div className="flex flex-wrap gap-2 lg:grid">
            <Skeleton className={cn(FIELD, 'h-11 max-lg:w-24')} />
            <Skeleton className={cn(FIELD, 'h-11 max-lg:w-24')} />
            <Skeleton className={cn(FIELD, 'h-11 w-24')} />
          </div>
        </div>
      </div>
      {preview ? (
        <ListPreviewSwitch
          filterKeys={benefitViewKeys}
          preview={
            <SectionCard
              id="benefits-preview-heading"
              title="혜택 목록"
              count={preview.total}
              unit="건"
            >
              <ul className="hub-results">
                {preview.benefits.map((benefit) => (
                  <li
                    key={benefit.service_id}
                    className="hub-row grid grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-4 lg:grid-cols-[minmax(0,1fr)_minmax(9rem,12rem)_auto] lg:gap-x-5"
                  >
                    <BenefitOverview
                      benefit={benefit}
                      audienceBadge={benefitAudienceBadge(benefit, null)}
                    />
                    {/* 펼침 화살표 자리 */}
                    <span
                      aria-hidden="true"
                      className="col-start-2 row-start-1 w-[18px] lg:col-start-3"
                    />
                  </li>
                ))}
              </ul>
            </SectionCard>
          }
        >
          {listCard}
        </ListPreviewSwitch>
      ) : (
        listCard
      )}
    </div>
  );
}
