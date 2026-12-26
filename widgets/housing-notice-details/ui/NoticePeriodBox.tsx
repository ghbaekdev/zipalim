import type { NoticePeriod } from '@/entities/housing-notices/lib/noticePeriod';

import { cn } from '@/shared/lib/cn';

import ClosedNoticeCard from './ClosedNoticeCard';

type Props = {
  period: NoticePeriod;
  className?: string;
};

/** 신청 기간과 남은 날. 좁은 화면은 머리에, 넓은 화면은 신청 버튼 위에 둔다. */
export default function NoticePeriodBox({ period, className }: Props) {
  if (period.title)
    return <ClosedNoticeCard title={period.title} text={period.text} className={className} />;
  return (
    <dl
      className={cn(
        'bg-hub-canvas grid grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 rounded-2xl px-4 py-3.5 tabular-nums',
        className,
      )}
    >
      <dt className="text-hub-muted text-[0.8125rem]">신청 기간</dt>
      <dd className="col-start-1 text-[0.9375rem] leading-normal font-bold">{period.text}</dd>
      {period.badge && (
        <dd className="text-hub-blue-ink col-start-2 row-span-2 row-start-1 text-right text-xl font-extrabold">
          {period.badgeLabel && (
            <span className="block max-w-28 text-xs leading-normal font-semibold">
              {period.badgeLabel}{' '}
            </span>
          )}
          {period.badge}
        </dd>
      )}
    </dl>
  );
}
