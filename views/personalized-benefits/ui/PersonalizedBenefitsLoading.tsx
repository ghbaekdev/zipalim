import BenefitTabs, { BenefitTab } from '@/widgets/benefit-navigation/ui/BenefitTabs';

import PageHeading from '@/shared/ui/PageHeading';
import Skeleton from '@/shared/ui/Skeleton';

import { benefitGroupTabs } from './PersonalizedBenefitsView';

/** PersonalizedBenefitsView와 같은 틀. 조건 줄과 결과 카드만 스켈레톤으로 둔다. */
export default function PersonalizedBenefitsLoading() {
  return (
    <main className="hub-page" aria-busy="true">
      <div className="hub-container hub-page-content">
        <PageHeading title="지원 혜택" loading>
          <BenefitTabs current={BenefitTab.PERSONAL} />
        </PageHeading>
        <div className="grid gap-3 sm:gap-4">
          {/* BenefitConditionStrip과 같은 틀 */}
          <div
            aria-hidden="true"
            className="hub-card flex flex-wrap items-center gap-x-5 gap-y-1 px-5 pt-2.5 pb-5 sm:px-7 lg:flex-nowrap lg:py-5"
          >
            <div className="flex min-h-11 items-center">
              <Skeleton className="h-6 w-16" />
            </div>
            <Skeleton className="bg-hub-soft h-8 w-full max-w-sm" />
          </div>
          <div className="hub-card p-5 sm:p-7">
            <Skeleton className="h-7 w-40" />
            <div aria-hidden="true" className="mt-4 mb-1 flex flex-wrap gap-2">
              {benefitGroupTabs.map(([value, label]) => (
                <span
                  key={value}
                  className="bg-hub-filter-surface text-hub-muted inline-flex min-h-11 items-center rounded-full px-4 text-sm font-semibold"
                >
                  {label}
                </span>
              ))}
            </div>
            <p role="status" className="sr-only">
              맞춤 혜택을 불러오는 중이에요.
            </p>
            {/* BenefitResults의 혜택 행: 지역·분류, 이름, 요약, 판정, 공식 안내 */}
            <ul aria-hidden="true" className="divide-hub-canvas divide-y">
              {[0, 1, 2].map((row) => (
                <li key={row} className="grid gap-2.5 py-4">
                  <Skeleton className="bg-hub-soft h-4 w-24" />
                  <Skeleton className={row % 2 ? 'h-6 w-40' : 'h-6 w-56'} />
                  <Skeleton className="bg-hub-soft h-4 w-full max-w-lg" />
                  <Skeleton className="bg-hub-soft h-6 w-48" />
                  <Skeleton className="h-5 w-16" />
                </li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </main>
  );
}
