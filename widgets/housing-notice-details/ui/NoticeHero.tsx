import type { ReactNode } from 'react';

import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';
import type { Figure } from '@/entities/housing-notices/model/figure';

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
  period: { text: string; badge: string | null } | null;
  /** 보증금·월세·면적·모집. 상세가 없으면 비어 있다. */
  figures: Figure[];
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
  const active = status === ApplicationStatus.OPEN || status === ApplicationStatus.UPCOMING;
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
      {figures.length > 0 && (
        <dl className="grid grid-cols-2 gap-x-3 gap-y-3.5 tabular-nums sm:grid-cols-4 lg:mt-auto">
          {figures.map(({ label, value }) => (
            <div key={label} className="min-w-0">
              <dt className="text-hub-subtle text-[0.8125rem]">{label}</dt>
              <dd className="mt-0.5 text-[1.0625rem] leading-snug font-bold tracking-tight">
                {value}
              </dd>
            </div>
          ))}
        </dl>
      )}
      {matchLine}
    </header>
  );
}
