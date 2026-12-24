import { formatKrw } from '@/entities/housing-notices/lib/formatHousingFacts';

import { PriceTableKind } from '../lib/areaPrices';
import type { AreaPrice, ListedHome, PriceTable } from '../lib/areaPrices';

type Props = {
  prices: NonNullable<PriceTable>;
  /** 집을 세는 말. '세대'나 '호' */
  unit: string;
};

/** 면적별 금액. 단지가 몇 곳이면 단지로 묶고, 몇 집뿐이면 집을 하나씩 적는다. */
export default function AreaPriceList({ prices, unit }: Props) {
  switch (prices.kind) {
    case PriceTableKind.HOMES:
      return <HomeList homes={prices.homes} />;
    case PriceTableKind.AREAS:
      return <AreaRows rows={prices.rows} unit={unit} maxRentKrw={highestRent(prices.rows)} />;
    case PriceTableKind.PLACES: {
      // 단지끼리도 막대를 견줄 수 있게 같은 눈금을 쓴다.
      const maxRentKrw = highestRent(prices.places.flatMap(({ rows }) => rows));
      return (
        <div className="space-y-5">
          {prices.places.map(({ name, rows }, index) => (
            <div key={index}>
              <h3 className="mb-2 font-bold">{name}</h3>
              <AreaRows rows={rows} unit={unit} maxRentKrw={maxRentKrw} />
            </div>
          ))}
        </div>
      );
    }
  }
}

function highestRent(rows: AreaPrice[]) {
  return Math.max(...rows.flatMap(({ bar }) => (bar ? [bar.base.rentKrw, bar.max.rentKrw] : [])));
}

type AreaRowsProps = { rows: AreaPrice[]; unit: string; maxRentKrw: number };

function AreaRows({ rows, unit, maxRentKrw }: AreaRowsProps) {
  return (
    <ul className="grid gap-2.5 sm:grid-cols-2">
      {rows.map(({ label, units, price, rent, bar }) => (
        <li key={label} className="bg-hub-canvas rounded-2xl p-4 tabular-nums">
          <div className="flex items-baseline justify-between gap-3">
            <p className="text-[1.0625rem] font-extrabold">{label}</p>
            {units !== null && (
              <p className="text-hub-muted shrink-0 text-sm">
                {units.toLocaleString('ko-KR')}
                {unit}
              </p>
            )}
          </div>
          {bar ? (
            <dl className="mt-3 space-y-3">
              <RentBar name="기본" point={bar.base} maxRentKrw={maxRentKrw} />
              {bar.max.depositKrw > bar.base.depositKrw && (
                <RentBar name="보증금 최대" point={bar.max} maxRentKrw={maxRentKrw} />
              )}
            </dl>
          ) : (
            <div className="mt-2 leading-relaxed font-semibold">
              <p>{price}</p>
              {rent && <p>{rent}</p>}
            </div>
          )}
        </li>
      ))}
    </ul>
  );
}

type RentBarProps = {
  name: string;
  point: NonNullable<AreaPrice['bar']>['base'];
  maxRentKrw: number;
};

/** 막대는 월세를 견준다. 뜻은 글자가 전한다. */
function RentBar({ name, point, maxRentKrw }: RentBarProps) {
  const { depositKrw, rentKrw } = point;
  return (
    <div>
      <dt className="text-hub-muted text-[0.8125rem]">{name}</dt>
      <dd>
        <p className="flex flex-wrap justify-between gap-x-3 text-[0.9375rem]">
          <span>보증금 {formatKrw(depositKrw)}</span>
          <strong>월 {formatKrw(rentKrw)}</strong>
        </p>
        <span aria-hidden="true" className="mt-1 block h-2 rounded-full bg-white">
          <span
            className="bg-hub-control block h-full rounded-full"
            style={{ width: `${maxRentKrw ? (rentKrw / maxRentKrw) * 100 : 0}%` }}
          />
        </span>
      </dd>
    </div>
  );
}

function HomeList({ homes }: { homes: ListedHome[] }) {
  return (
    <ul className="grid gap-2.5">
      {homes.map(({ name, area, price, maxPrice }, index) => (
        <li key={index} className="bg-hub-canvas rounded-2xl p-4 leading-relaxed tabular-nums">
          <p className="font-bold">{[name, area].filter(Boolean).join(', ')}</p>
          <p className="font-semibold">{price}</p>
          {maxPrice && <p className="text-hub-muted text-sm">{maxPrice}</p>}
        </li>
      ))}
    </ul>
  );
}
