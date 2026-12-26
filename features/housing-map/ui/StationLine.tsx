import { TrainFront } from 'lucide-react';

import { cn } from '@/shared/lib/cn';

import { formatDistance } from '../lib/describeMapNotice';
import type { StationLabel } from '../lib/stationLabel';

type Props = {
  station: StationLabel;
  /** 목록 줄처럼 좁은 곳에서는 아이콘과 글자를 줄인다. */
  compact?: boolean;
  className?: string;
};

/** 가까운 지하철역 한 줄. 거리는 도보 경로가 아니라 직선거리다. */
export default function StationLine({ station, compact = false, className }: Props) {
  return (
    <span
      className={cn(
        'flex min-w-0 items-center gap-1.5 tabular-nums',
        compact ? 'text-[13px]' : 'text-sm',
        className,
      )}
    >
      <span
        aria-hidden="true"
        className={cn(
          'bg-hub-filter-blue-surface text-hub-filter-blue inline-flex shrink-0 items-center justify-center rounded-md',
          compact ? 'size-5' : 'size-6',
        )}
      >
        <TrainFront className={compact ? 'size-3' : 'size-3.5'} strokeWidth={2.25} />
      </span>
      <span className="sr-only">가까운 역 </span>
      <span className="truncate font-semibold">{station.name}</span>
      {station.line && (
        <span className="border-hub-line text-hub-muted shrink-0 rounded border px-1 text-xs leading-[1.125rem] font-medium">
          {station.line}
        </span>
      )}
      <span className="text-hub-muted shrink-0">직선 {formatDistance(station.distanceM)}</span>
      {station.placeName && <span className="text-hub-muted truncate">· {station.placeName}</span>}
    </span>
  );
}
