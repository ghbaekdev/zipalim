import Link from 'next/link';
import type { ReactNode } from 'react';

import { AdPlacement } from '@/shared/lib/adPlacements';
import AdSlot from '@/shared/ui/AdSlot';
import PolicyChangeLink from '@/shared/ui/PolicyChangeLink';

import ChannelFollowCard from './ChannelFollowCard';
import RecentArticlesCard from './RecentArticlesCard';

type Props = {
  /** 지금 상황을 말하는 첫 문장 */
  headline: ReactNode;
  housingMatch: ReactNode;
  /** 공고 카드들. 급한 순서로 왼쪽 칸에 쌓인다. */
  highlights: ReactNode;
  benefits: ReactNode;
};

/** 회색 바탕에 카드를 쌓는 첫 화면 */
export default function SupportHubView({ headline, housingMatch, highlights, benefits }: Props) {
  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content flex flex-col gap-3 sm:gap-4">
        <PolicyChangeLink className="text-hub-muted hover:text-hub-ink -mt-2 flex min-h-11 items-center self-start px-1 text-sm underline underline-offset-3" />
        {headline}
        {housingMatch}

        <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-[minmax(0,3fr)_minmax(0,2fr)]">
          <div className="grid min-w-0 gap-3 sm:gap-4">{highlights}</div>
          <div className="grid min-w-0 gap-3 sm:gap-4">
            {/* 좁은 화면에서는 제목이 바탕에 놓이고 혜택마다 카드가 된다. */}
            <section
              aria-labelledby="hub-benefits"
              className="min-w-0 sm:rounded-3xl sm:bg-white sm:px-3 sm:pt-6 sm:pb-3"
            >
              <div className="flex min-h-11 items-center justify-between gap-3 px-1 max-sm:pt-2 max-sm:pb-1 sm:px-5">
                <h2 id="hub-benefits" className="text-lg font-bold tracking-tight sm:text-xl">
                  지원 혜택
                </h2>
                <Link
                  href="/benefits"
                  aria-label="지원 혜택 전체 보기"
                  className="text-hub-muted hover:text-hub-ink sm:text-hub-subtle inline-flex min-h-11 shrink-0 items-center text-sm sm:text-[0.9375rem]"
                >
                  전체 보기
                </Link>
              </div>
              {benefits}
            </section>
            <RecentArticlesCard />
            <ChannelFollowCard />
            <AdSlot placement={AdPlacement.HOME} />
          </div>
        </div>
      </div>
    </main>
  );
}
