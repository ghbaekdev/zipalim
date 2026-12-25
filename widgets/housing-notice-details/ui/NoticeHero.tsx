import type { ReactNode } from 'react';

import type { NoticePeriod } from '@/entities/housing-notices/lib/noticePeriod';
import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';

import Badge from '@/shared/ui/Badge';

import NoticePeriodBox from './NoticePeriodBox';

type Props = {
  title: string;
  /** 제목 위에 "정정 공고"를 붙일지 */
  corrected: boolean;
  status: string;
  /** 기관 · 유형 · 지역 */
  metadata: string;
  announceDate: string | null;
  /** 취소·정정 중인 공고면 null */
  period: NoticePeriod | null;
  /** 보증금·월세·면적·모집. 상세가 없으면 비운다. */
  figures?: ReactNode;
  /** 내 조건 한 줄 */
  matchLine?: ReactNode;
  children?: ReactNode;
};

/** 공고 상세의 머리 */
export default function NoticeHero({
  title,
  corrected,
  status,
  metadata,
  announceDate,
  period,
  figures,
  matchLine,
  children,
}: Props) {
  const active =
    status === ApplicationStatus.OPEN ||
    status === ApplicationStatus.UPCOMING ||
    status === period?.status;
  return (
    <header
      id="notice-overview"
      className="hub-card hub-card-body flex scroll-mt-4 flex-col gap-4 sm:gap-5"
    >
      <div>
        <div className="text-hub-subtle flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <Badge tone={active ? 'blue' : 'neutral'}>{status}</Badge>
          <p className="min-w-0">
            {metadata}
            {announceDate && (
              <span className="tabular-nums"> · 공고일 {announceDate.replaceAll('-', '.')}</span>
            )}
          </p>
        </div>
        {corrected && <Badge className="mt-3 inline-block">정정 공고</Badge>}
        <h1 className="hub-page-heading mt-2.5">{title}</h1>
        {children}
      </div>
      {period && <NoticePeriodBox period={period} className="lg:hidden" />}
      {figures}
      {matchLine}
    </header>
  );
}
