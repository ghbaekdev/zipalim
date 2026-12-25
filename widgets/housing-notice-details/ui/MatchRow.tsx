import { Check, CircleHelp, X } from 'lucide-react';

import { AssessmentStatus } from '@/entities/housing-notices/model/housingNotice';
import type { AssessmentItem } from '@/entities/housing-notices/model/housingNotice';

import { cn } from '@/shared/lib/cn';

import { reasonText } from '../lib/matchSummary';
import ComparisonBar from './ComparisonBar';

const statusMarks = {
  [AssessmentStatus.ELIGIBLE]: {
    Icon: Check,
    className: 'bg-hub-filter-blue-surface text-hub-blue-ink',
  },
  [AssessmentStatus.UNKNOWN]: {
    Icon: CircleHelp,
    className: 'bg-hub-filter-surface text-hub-muted',
  },
  [AssessmentStatus.INELIGIBLE]: {
    Icon: X,
    className: 'bg-hub-urgent-surface text-hub-urgent-ink',
  },
};

/** 비교한 조건 하나. 기준, 내 값, 금액이면 막대를 보여준다. */
export default function MatchRow({ item }: { item: AssessmentItem }) {
  const { label, status, reason, requirement, mine, missing, comparison } = item;
  const { Icon, className } = statusMarks[status];
  const unknown = status === AssessmentStatus.UNKNOWN;
  const value = mine ?? (unknown ? (missing ? '아직 몰라요' : '공고 확인') : null);
  return (
    <li className="grid grid-cols-[1.5rem_minmax(0,1fr)_fit-content(45%)] items-center gap-x-3 py-3">
      <span className={cn('grid size-6 place-items-center rounded-full', className)}>
        <Icon aria-hidden="true" className="size-4" strokeWidth={2.5} />
        <span className="sr-only">{status}</span>
      </span>
      <div className="min-w-0">
        <p className="text-[0.9375rem] leading-normal font-bold">{label}</p>
        <p className="text-hub-muted text-sm leading-normal">{requirement ?? reason}</p>
      </div>
      {value && (
        <p
          className={cn(
            'text-right text-[0.9375rem] font-bold',
            unknown && !mine && 'text-hub-muted',
            status === AssessmentStatus.INELIGIBLE && 'text-hub-urgent-ink',
          )}
        >
          {mine && <span className="sr-only">내 조건 </span>}
          {value}
        </p>
      )}
      {unknown && requirement && (
        <p className="text-hub-muted col-span-2 col-start-2 mt-0.5 text-sm leading-normal">
          {reasonText(item)}
        </p>
      )}
      {comparison && (
        <div className="col-span-2 col-start-2 mt-1.5">
          <ComparisonBar comparison={comparison} />
        </div>
      )}
    </li>
  );
}
