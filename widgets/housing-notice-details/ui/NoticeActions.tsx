import type { ReactNode } from 'react';

import type { NoticePeriod } from '@/entities/housing-notices/lib/noticePeriod';

import { cn } from '@/shared/lib/cn';
import Button from '@/shared/ui/Button';

import type { NoticeLink } from '../lib/noticeLinks';
import NoticeLinkButton from './NoticeLinkButton';
import NoticePeriodBox from './NoticePeriodBox';

type Props = {
  /** 취소·정정 중인 공고면 null */
  period: NoticePeriod | null;
  /** 신청이나 이 공고에서 할 일 하나 */
  main?: ReactNode;
  /** main이 공식 공고가 아닐 때 그 아래에 두는 공식 공고 */
  side?: NoticeLink | null;
  /** 공고문 PDF. 기관이 HWP로만 올려 우리가 바꾼 사본이면 converted */
  original?: { url: string; converted?: boolean };
  /** 저장과 공유. 좁은 화면에서는 하단 막대(NoticeActionBar)가 대신한다. */
  controls: ReactNode;
  mapLink?: ReactNode;
  calendarLink?: ReactNode;
};

/** 머리 옆(좁은 화면은 아래)의 신청 버튼 묶음 */
export default function NoticeActions({
  period,
  main,
  side,
  original,
  controls,
  mapLink,
  calendarLink,
}: Props) {
  return (
    <section
      aria-label="신청과 바로가기"
      className="hub-card grid content-start gap-2 p-5 sm:px-8 lg:px-5"
    >
      {period && <NoticePeriodBox period={period} className="max-lg:hidden" />}
      <div
        className={cn('flex gap-2 empty:hidden', side && 'flex-wrap [&>:first-child]:basis-full')}
      >
        {main}
        {side && (
          <NoticeLinkButton link={side} variant="secondary" className="text-sm font-semibold" />
        )}
        {original && (
          <Button
            asChild
            variant="secondary"
            className={cn(
              'flex min-h-13 items-center justify-center rounded-[0.875rem] px-4 text-sm font-semibold sm:max-lg:px-8',
              // 끝난 공고가 아니면 좁은 화면에서는 하단 막대가 원문을 연다.
              !period?.title && 'max-sm:hidden',
            )}
          >
            <a href={original.url} target="_blank" rel="noreferrer">
              {original.converted ? 'PDF 변환본' : '원문 보기'}
            </a>
          </Button>
        )}
      </div>
      {/* 지도·캘린더 버튼은 없는 공고가 있어, 남은 버튼이 줄을 채우게 늘린다. */}
      <div className="flex flex-wrap gap-2 max-sm:not-has-[>a]:hidden [&_:is(a,button)]:min-h-12 [&_:is(a,button)]:w-full [&_:is(a,button)]:rounded-xl [&_:is(a,button)]:px-2 [&_:is(a,button)]:text-sm [&>*]:flex-[1_1_calc(50%-0.25rem)] sm:max-lg:[&>*]:flex-[1_1_8.5rem]">
        <div className="flex gap-2 max-sm:hidden sm:max-lg:flex-[2_1_17.5rem]! lg:basis-full! [&>*]:flex-1">
          {controls}
        </div>
        {mapLink}
        {calendarLink}
      </div>
    </section>
  );
}
