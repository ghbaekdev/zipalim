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
  /** 저장한 공고와 공고 카드 */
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

        <div className="grid min-w-0 gap-3 sm:gap-4">{highlights}</div>

        <div className="grid items-start gap-3 sm:gap-4 lg:grid-cols-2">
          <section aria-labelledby="hub-benefits" className="min-w-0">
            <div className="flex min-h-11 items-center justify-between gap-3 px-1 pt-2 pb-1">
              <h2 id="hub-benefits" className="text-lg font-bold tracking-tight sm:text-xl">
                지원 혜택
              </h2>
              <Link
                href="/benefits"
                aria-label="지원 혜택 전체 보기"
                className="text-hub-muted hover:text-hub-ink inline-flex min-h-11 shrink-0 items-center text-sm sm:text-[0.9375rem]"
              >
                전체 보기
              </Link>
            </div>
            {benefits}
          </section>
          <div className="min-w-0 lg:pt-3">
            <RecentArticlesCard />
          </div>
        </div>
        <ChannelFollowCard />
        <AdSlot placement={AdPlacement.HOME} />
      </div>
    </main>
  );
}
