import type { FinderHome, PriceAxis, PriceBasis } from '../model/homeFinder';
import { PRICE_RULES } from '../model/homeFinder.ts';
import { priceAt, sortedPrices } from './sortedPrices.ts';

type Priced = Pick<FinderHome, 'depositKrw' | 'monthlyRentKrw'>;

const MAX_BARS = 13;
/** 비싼 집 몇 채 때문에 막대가 넓어지지 않게, 이 지점까지만 막대에 맞춘다. */
const FIT_RATIO = 0.85;

/** 공고 전체 집으로 한 번 정하는 가로축. 금액을 아는 집이 하나 이상이어야 한다. */
export function priceAxis(homes: Priced[], basis: PriceBasis): PriceAxis {
  const prices = sortedPrices(homes, basis);
  const [min] = prices;
  const maxKrw = prices[prices.length - 1];
  const { barSteps } = PRICE_RULES[basis];
  const startOf = (step: number) => Math.floor(min / step) * step;
  const stepKrw =
    barSteps.find((step) => (priceAt(prices, FIT_RATIO) - startOf(step)) / step <= MAX_BARS) ??
    barSteps[barSteps.length - 1];
  const startKrw = startOf(stepKrw);
  const needed = Math.floor((maxKrw - startKrw) / stepKrw) + 1;
  return {
    startKrw,
    stepKrw,
    size: Math.min(needed, MAX_BARS),
    maxKrw,
    overflow: needed > MAX_BARS,
  };
}

/** 막대마다 집 수와, 예산 안이라 칠할 비율. 예산이 없으면 모두 칠한다. */
export function priceBars(
  { startKrw, stepKrw, size, maxKrw, overflow }: PriceAxis,
  homes: Priced[],
  basis: PriceBasis,
  budgetKrw: number | null,
): { count: number; filledPercent: number }[] {
  const counts = Array<number>(size).fill(0);
  for (const price of sortedPrices(homes, basis))
    counts[Math.min(size - 1, Math.floor((price - startKrw) / stepKrw))] += 1;
  return counts.map((count, index) => {
    if (budgetKrw === null || budgetKrw >= maxKrw) return { count, filledPercent: 100 };
    const from = startKrw + index * stepKrw;
    const width = overflow && index === size - 1 ? maxKrw - from : stepKrw;
    const percent = ((budgetKrw - from) / width) * 100;
    return { count, filledPercent: Math.min(100, Math.max(0, percent)) };
  });
}
