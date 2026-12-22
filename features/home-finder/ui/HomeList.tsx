import { splitStationName } from '@/features/housing-map/lib/stationLabel';
import StationLine from '@/features/housing-map/ui/StationLine';

import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import type { FinderHome } from '../model/homeFinder';
import { PriceBasis } from '../model/homeFinder';

type Props = {
  homes: FinderHome[];
  basis: PriceBasis;
  /** 이 집을 전환 계산기에서 연다. 계산기가 없으면 비운다. */
  onConvert?: (home: FinderHome) => void;
};

export default function HomeList({ homes, basis, onConvert }: Props) {
  return (
    <ul className="divide-hub-canvas divide-y">
      {homes.map((home) => {
        const { price, extra } = priceText(home, basis);
        return (
          <li key={home.key} className="grid gap-1 py-3.5 text-sm">
            <div className="flex items-baseline justify-between gap-3">
              <p className="min-w-0 text-base leading-snug font-semibold">{home.name}</p>
              <p className="shrink-0 text-[1.0625rem] font-bold tabular-nums">{price}</p>
            </div>
            <div className="text-hub-muted flex items-baseline justify-between gap-3 tabular-nums">
              <p>
                {home.region} ·{' '}
                {home.exclusiveAreaM2 === null
                  ? '면적은 공고문 확인'
                  : `전용 ${home.exclusiveAreaM2}㎡`}
              </p>
              {extra && <p className="shrink-0">{extra}</p>}
            </div>
            {home.station && (
              <StationLine
                compact
                station={{
                  ...splitStationName(home.station.name),
                  distanceM: home.station.distanceM,
                }}
              />
            )}
            <p className="text-hub-muted text-[0.8125rem] leading-relaxed">
              {home.supplies
                .map(({ type, count }) =>
                  count === null ? `${type} · 호수는 공고문 확인` : `${type} ${count}호`,
                )
                .join(', ')}
            </p>
            {onConvert && Boolean(home.depositKrw && home.monthlyRentKrw) && (
              <button
                type="button"
                onClick={() => onConvert(home)}
                className="text-hub-accent focus-visible:outline-ring min-h-11 w-fit cursor-pointer font-semibold hover:underline focus-visible:outline-2"
              >
                보증금 바꿔보기<span className="sr-only">, {home.name}</span>
              </button>
            )}
          </li>
        );
      })}
    </ul>
  );
}

function priceText({ depositKrw, monthlyRentKrw }: FinderHome, basis: PriceBasis) {
  const unknown = '금액은 공고문 확인';
  if (basis === PriceBasis.DEPOSIT)
    return {
      price: depositKrw === null ? unknown : formatKrw(depositKrw),
      extra: monthlyRentKrw ? `월 ${formatKrw(monthlyRentKrw)}` : null,
    };
  return {
    price: monthlyRentKrw === null ? unknown : `월 ${formatKrw(monthlyRentKrw)}`,
    extra: depositKrw === null ? null : `보증금 ${formatKrw(depositKrw)}`,
  };
}
