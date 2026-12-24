import { cn } from '@/shared/lib/cn';

import { gapText } from '../lib/matchSummary';

type Props = { comparison: { value: number; limit: number } };

/** 기준 안이면 기준까지, 넘으면 내 값까지가 전체 폭이다. 막대의 뜻은 옆의 글자가 전한다. */
export default function ComparisonBar({ comparison }: Props) {
  const { value, limit } = comparison;
  const over = value > limit;
  const percent = (over ? limit / value : limit ? value / limit : 1) * 100;
  return (
    <div className="flex items-center gap-3">
      <span
        aria-hidden="true"
        className="bg-hub-filter-blue-surface relative h-2 flex-1 rounded-full"
      >
        <span
          className={cn('block h-full rounded-full', over ? 'bg-hub-urgent' : 'bg-primary')}
          style={{ width: over ? '100%' : `${percent}%` }}
        />
        {over && (
          <span
            className="bg-hub-ink absolute -inset-y-1 w-0.5 -translate-x-1/2 ring-2 ring-white"
            style={{ left: `${percent}%` }}
          />
        )}
      </span>
      <span
        className={cn(
          'text-sm font-bold whitespace-nowrap',
          over ? 'text-hub-urgent-ink' : 'text-hub-blue-ink',
        )}
      >
        {gapText(comparison)}
      </span>
    </div>
  );
}
