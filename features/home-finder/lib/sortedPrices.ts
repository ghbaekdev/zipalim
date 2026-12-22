import type { FinderHome, PriceBasis } from '../model/homeFinder';
import { homePrice } from '../model/homeFinder.ts';

/** 금액을 아는 집의 금액. 낮은 순 */
export const sortedPrices = (
  homes: Pick<FinderHome, 'depositKrw' | 'monthlyRentKrw'>[],
  basis: PriceBasis,
) => homes.flatMap((home) => homePrice(home, basis) ?? []).sort((a, b) => a - b);

/** 낮은 쪽에서 ratio 지점의 금액 */
export const priceAt = (prices: number[], ratio: number) =>
  prices[Math.floor((prices.length - 1) * ratio)];
