import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import type { PriceAxis } from '../model/homeFinder';

type Props = {
  /** 그래프를 대신 읽어 줄 문장 */
  label: string;
  axis: PriceAxis;
  bars: { count: number; filledPercent: number }[];
};

/** 가격대별 집 수. 예산 안은 파란색이다. */
export default function PriceChart({ label, axis, bars }: Props) {
  const top = Math.max(1, ...bars.map(({ count }) => count));
  const { startKrw, stepKrw, size, overflow } = axis;
  return (
    <div className="grid gap-1.5">
      <div role="img" aria-label={label} className="flex h-15 items-end gap-0.75">
        {bars.map(({ count, filledPercent }, index) => (
          <div
            key={index}
            className="min-h-0.5 flex-1 rounded-t-[3px]"
            style={{
              height: `${(count / top) * 100}%`,
              background: `linear-gradient(to right, var(--color-primary) ${filledPercent}%, var(--color-hub-line) ${filledPercent}%)`,
            }}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="text-hub-subtle flex justify-between text-[0.8125rem] tabular-nums"
      >
        <span>{formatKrw(startKrw)}</span>
        <span>
          {overflow
            ? `${formatKrw(startKrw + (size - 1) * stepKrw)} 이상`
            : formatKrw(startKrw + size * stepKrw)}
        </span>
      </div>
    </div>
  );
}
