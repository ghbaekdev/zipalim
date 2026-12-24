import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

import { cn } from '@/shared/lib/cn';

import { NOTICE_BODY_ID } from '../model/noticeBody';

type Props = {
  title: string;
  /**
   * 미혼만 신청하는 공고. 모두에게 펼친 채로 보내고, 기혼인 사람에게만 CloseNoticeBody가 접는다.
   * 접히지 않는 사람에게는 접는 줄이 보이지 않는다.
   */
  foldsForCouples?: boolean;
  children: ReactNode;
};

/** 질문별 묶음 전체를 접는 자리. 접혀 있어도 내용은 첫 HTML에 있다. */
export default function NoticeBodyFold({ title, foldsForCouples = false, children }: Props) {
  return (
    <details id={NOTICE_BODY_ID} open={foldsForCouples} className="group/body min-w-0">
      <summary
        className={cn(
          'hub-card min-h-13 cursor-pointer list-none items-center justify-between gap-3 px-5 py-4 group-open/body:mb-3 sm:px-8 sm:py-6 sm:group-open/body:mb-4 [&::-webkit-details-marker]:hidden',
          foldsForCouples ? 'hidden group-has-[[data-couple-blocked]]/notice:flex' : 'flex',
        )}
      >
        <h2 className="text-lg font-bold tracking-tight sm:text-xl">{title}</h2>
        <ChevronDown
          aria-hidden="true"
          className="size-5 shrink-0 group-open/body:rotate-180 motion-safe:transition-transform"
        />
      </summary>
      <div className="grid gap-3 sm:gap-4">{children}</div>
    </details>
  );
}
