import { cn } from '@/shared/lib/cn';

type Props = {
  /** badge는 'D-4', '선착순' 같은 말. 없으면 null */
  period: { text: string; badge: string | null };
  className?: string;
};

/** 신청 기간과 남은 날. 좁은 화면은 머리에, 넓은 화면은 신청 버튼 위에 둔다. */
export default function NoticePeriodBox({ period, className }: Props) {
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
        <dd className="text-hub-blue-ink col-start-2 row-span-2 row-start-1 text-xl font-extrabold">
          {period.badge}
        </dd>
      )}
    </dl>
  );
}
