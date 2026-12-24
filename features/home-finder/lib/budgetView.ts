import type { FinderHome, HomeFilters, PriceBasis } from '../model/homeFinder';
import { filterHomes, homesInDivision } from './filterHomes.ts';
import { priceAxis, priceBars } from './priceBars.ts';
import { quickPrices } from './quickPrices.ts';
import { sortedPrices } from './sortedPrices.ts';
import { raiseBudget } from './suggestChanges.ts';

/**
 * 예산 칸에 보여줄 그래프와 빠른 선택. 공고의 금액을 하나도 모르면 null.
 * 가로축은 고른 유형의 금액으로 정하고, 면적과 지역을 바꿔도 그대로 둔다.
 */
export function budgetView(homes: FinderHome[], filters: HomeFilters, basis: PriceBasis) {
  if (!sortedPrices(homes, basis).length) return null;
  const division = homesInDivision(homes, filters, basis);
  const axis = sortedPrices(division, basis).length ? priceAxis(division, basis) : null;
  const listed = filterHomes(homes, { ...filters, maxKrw: null }, basis);
  return {
    // 고른 유형의 금액을 모르면 그릴 수 없다. 넣어 둔 예산은 고칠 수 있게 칸은 남긴다.
    chart: axis && { axis, bars: priceBars(axis, listed, basis, filters.maxKrw) },
    quick: quickPrices(division, basis),
    raise: raiseBudget(homes, filters, basis),
  };
}
