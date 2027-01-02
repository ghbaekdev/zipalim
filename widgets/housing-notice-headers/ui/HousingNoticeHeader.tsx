import type { ReactNode } from 'react';

import { ApplicationStatus } from '@/entities/housing-notices/model/applicationStatus';

import { cn } from '@/shared/lib/cn';
import Badge from '@/shared/ui/Badge';
import Button from '@/shared/ui/Button';

type Props = {
  title: string;
  status: string;
  metadata: string;
  announceDate?: string | null;
  period?: string;
  facts?: string[];
  saveControl?: ReactNode;
  shareControl?: ReactNode;
  /** 지도 화면이 이 공고를 보여줄 때 "지도에서 보기" */
  mapLink?: ReactNode;
  /** 캘린더에 이 공고가 있을 때 "캘린더에서 보기" */
  calendarLink?: ReactNode;
  official?: { url: string; label: string };
  pdfUrl?: string | null;
  /** 기관이 HWP로만 올려 우리가 PDF로 바꾼 사본이면 true */
  pdfConverted?: boolean;
  children?: ReactNode;
};

export default function HousingNoticeHeader({
  title,
  status,
  metadata,
  announceDate,
  period,
  facts,
  saveControl,
  shareControl,
  mapLink,
  calendarLink,
  official,
  pdfUrl,
  pdfConverted,
  children,
}: Props) {
  return (
    <header id="notice-overview" className="hub-card hub-card-body scroll-mt-4">
      <div className="mb-3 flex items-start justify-between gap-4">
        <p className="text-hub-subtle flex min-w-0 flex-wrap items-center gap-x-2 gap-y-1 text-sm sm:min-h-11">
          <Badge tone={status === ApplicationStatus.OPEN ? 'blue' : 'neutral'}>{status}</Badge>
          <span>{metadata}</span>
          {announceDate && (
            <span className="tabular-nums">공고일 {announceDate.replaceAll('-', '.')}</span>
          )}
        </p>
        {/* 좁은 화면에서는 하단 막대(NoticeActionBar)가 대신한다. */}
        <div className="flex shrink-0 items-center gap-2 max-sm:hidden">
          {saveControl}
          {shareControl}
        </div>
      </div>
      <h1 className="hub-page-heading">{title}</h1>
      <dl className="bg-hub-canvas mt-5 grid grid-cols-[4.5rem_1fr] gap-x-3 gap-y-1.5 rounded-2xl p-4 text-[0.9375rem] tabular-nums sm:px-6 sm:py-5 sm:text-base">
        <dt className="text-hub-muted">신청 기간</dt>
        <dd className="font-semibold">{period ?? '확인 필요'}</dd>
        {facts && (
          <>
            <dt className="text-hub-muted">공급 조건</dt>
            <dd>{facts.join(' · ')}</dd>
          </>
        )}
      </dl>
      <div
        className={cn(
          'mt-4 flex flex-wrap items-center gap-2 text-sm sm:mt-5 max-sm:[&>a]:grow max-sm:[&>a]:px-3 max-sm:[&>a]:whitespace-nowrap',
          !mapLink && !calendarLink && 'max-sm:hidden',
        )}
      >
        {/* 좁은 화면에서는 하단 막대에 같은 버튼이 있다. */}
        {official && (
          <Button
            asChild
            variant="primary"
            className="inline-flex min-h-13 items-center justify-center rounded-[0.875rem] px-7 max-sm:hidden"
          >
            <a href={official.url} target="_blank" rel="noreferrer">
              {official.label}
            </a>
          </Button>
        )}
        {mapLink}
        {calendarLink}
        {pdfUrl && (
          <a
            href={pdfUrl}
            target="_blank"
            rel="noreferrer"
            className="text-hub-blue-ink inline-flex min-h-11 items-center px-3 font-bold hover:underline max-sm:hidden"
          >
            {pdfConverted ? 'PDF 변환본 보기' : '원문 보기'}
          </a>
        )}
      </div>
      {children}
    </header>
  );
}
