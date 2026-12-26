import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';

import { cn } from '@/shared/lib/cn';

type Props = {
  id?: string;
  title: string;
  count: number;
  status: AssessmentStatus;
};

const countClass = {
  [AssessmentStatus.ELIGIBLE]: 'bg-hub-filter-blue-surface text-hub-blue-ink',
  [AssessmentStatus.UNKNOWN]: 'bg-hub-filter-surface text-hub-muted',
  [AssessmentStatus.INELIGIBLE]: 'bg-hub-urgent-surface text-hub-urgent-ink',
};

/** 같은 결과끼리 묶은 조건의 제목과 개수 */
export default function MatchGroupHeading({ id, title, count, status }: Props) {
  return (
    <h3
      id={id}
      className="flex items-center justify-between gap-3 pt-3.5 pb-1 text-[0.9375rem] font-extrabold"
    >
      {title}
      <span
        className={cn('shrink-0 rounded-full px-2.5 py-0.5 text-sm font-bold', countClass[status])}
      >
        {count}개
      </span>
    </h3>
  );
}
