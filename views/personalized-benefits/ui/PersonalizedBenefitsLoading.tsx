import { ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import PageHeading from '@/shared/ui/PageHeading';
import Skeleton from '@/shared/ui/Skeleton';

import { benefitGroupTabs, personalizedBenefitsDescription } from './PersonalizedBenefitsView';

/** PersonalizedBenefitsView와 같은 틀. 지역 카드와 결과 카드만 스켈레톤으로 둔다. */
export default function PersonalizedBenefitsLoading() {
  return (
    <main className="hub-page" aria-busy="true">
      <div className="hub-container hub-page-content sm:pt-6">
        <Link
          href="/benefits"
          className="text-hub-blue-ink mb-1 inline-flex min-h-11 items-center gap-1.5 px-1 text-[0.9375rem] font-semibold hover:underline"
        >
          <ArrowLeft size={16} aria-hidden="true" /> 전체 지원 혜택
        </Link>
        <PageHeading
          title="우리 집에 맞는 혜택"
          description={personalizedBenefitsDescription}
          loading
        />
        <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-[21rem_minmax(0,1fr)]">
          <div aria-hidden="true" className="hub-card space-y-3 p-5 sm:p-7">
            <Skeleton className="h-6 w-24" />
            <Skeleton className="bg-hub-soft h-5 w-full" />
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
