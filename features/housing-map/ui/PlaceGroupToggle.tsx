import { cn } from '@/shared/lib/cn';

import type { MapListNotice } from '../model/types';

type Props = {
  notice: Pick<MapListNotice, 'group' | 'places'>;
  showsAll: boolean;
  onChange: (showsAll: boolean) => void;
  className?: string;
};

/** "신혼부부 집 15곳 / 전체 44곳". 먼저 보여줄 묶음이 없는 공고에서는 그리지 않는다. */
export default function PlaceGroupToggle({
  notice: { group, places },
  showsAll,
  onChange,
  className,
}: Props) {
  if (!group) return null;
  const options = [
    { label: `${group.label} 집 ${group.places.length}곳`, all: false },
    { label: `전체 ${places.length}곳`, all: true },
  ];
  return (
    <div
      role="group"
      aria-label="보여줄 단지"
      className={cn('bg-hub-filter-surface flex rounded-[0.875rem] p-0.75', className)}
    >
      {options.map(({ label, all }) => (
        <button
          key={label}
          type="button"
          aria-pressed={showsAll === all}
          onClick={() => showsAll !== all && onChange(all)}
          className="text-hub-muted aria-pressed:text-hub-filter-blue focus-visible:outline-ring min-h-11 flex-1 cursor-pointer rounded-xl px-3 text-sm font-semibold whitespace-nowrap tabular-nums focus-visible:outline-2 aria-pressed:bg-white aria-pressed:font-bold aria-pressed:shadow-[0_1px_3px_rgb(25_31_40/0.14)]"
        >
          {label}
        </button>
      ))}
    </div>
  );
}
