import type { FinderHome, HomeFilters } from '../model/homeFinder';
import { homePrice, HomeSort, PriceBasis } from '../model/homeFinder.ts';

/** 조건끼리는 모두 맞아야 하고, 지역과 공급 유형 안에서는 하나만 맞으면 된다. */
export function filterHomes(
  homes: FinderHome[],
  { maxKrw, area, regions, supplies }: HomeFilters,
  basis: PriceBasis,
): FinderHome[] {
  return homes.filter((home) => {
    const price = homePrice(home, basis);
    const size = home.exclusiveAreaM2;
    return (
      (maxKrw === null || (price !== null && price <= maxKrw)) &&
      (!area || (size !== null && size >= area.min && size < area.max)) &&
      (!regions.length || regions.includes(home.region)) &&
      (!supplies.length || home.supplies.some(({ type }) => supplies.includes(type)))
    );
  });
}

/** 낮을수록 앞에 온다. 값을 모르는 집은 맨 뒤, 같으면 단지 이름순이다. */
export function sortHomes(homes: FinderHome[], sort: HomeSort, basis: PriceBasis): FinderHome[] {
  const rank = (home: FinderHome) => {
    if (sort === HomeSort.STATION) return home.station?.distanceM ?? Infinity;
    if (sort === HomeSort.AREA) return -(home.exclusiveAreaM2 ?? -Infinity);
    return (sort === HomeSort.DEPOSIT ? home.depositKrw : homePrice(home, basis)) ?? Infinity;
  };
  return homes.toSorted((a, b) => {
    const [left, right] = [rank(a), rank(b)];
    return left === right ? a.name.localeCompare(b.name, 'ko') : left < right ? -1 : 1;
  });
}

export function sortOptions(
  homes: FinderHome[],
  basis: PriceBasis,
): { value: HomeSort; label: string }[] {
  const price =
    basis === PriceBasis.DEPOSIT
      ? [{ value: HomeSort.PRICE, label: '전세금 낮은 순' }]
      : [
          { value: HomeSort.PRICE, label: '월세 낮은 순' },
          { value: HomeSort.DEPOSIT, label: '보증금 낮은 순' },
        ];
  return [
    ...price,
    ...(homes.some(({ station }) => station)
      ? [{ value: HomeSort.STATION, label: '역 가까운 순' }]
      : []),
    { value: HomeSort.AREA, label: '넓은 순' },
  ];
}
