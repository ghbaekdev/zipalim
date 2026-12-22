import type { FinderHome, PriceBasis } from '../model/homeFinder';
import { PRICE_RULES } from '../model/homeFinder.ts';
import { priceAt, sortedPrices } from './sortedPrices.ts';

const RATIOS = [0.1, 0.25, 0.5];

/** 한 번에 고를 금액. 세 금액이 겹치면 더 작은 단위로 내림하고, 그래도 겹치면 줄어든다. */
export function quickPrices(
  homes: Pick<FinderHome, 'depositKrw' | 'monthlyRentKrw'>[],
  basis: PriceBasis,
): number[] {
  const prices = sortedPrices(homes, basis);
  if (!prices.length) return [];
  let choices: number[] = [];
  for (const step of PRICE_RULES[basis].quickSteps) {
    const rounded = RATIOS.map((ratio) => Math.floor(priceAt(prices, ratio) / step) * step);
    choices = [...new Set(rounded)].filter((price) => price >= prices[0]);
    if (choices.length === RATIOS.length) break;
  }
  return choices;
}
