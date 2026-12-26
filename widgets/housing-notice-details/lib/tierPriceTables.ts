import type { HousingDetail, PriceTier } from '@/entities/housing-notices/model/housingDetail';

import {
  mergeTieredUnits,
  placesInTier,
} from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import type { PriceTable } from './areaPrices';
import { areaPrices } from './areaPrices.ts';

/** 한 구간의 금액. 모든 구간을 함께 적은 것은 supplyType이 null이다. */
export type TierPriceTable = { supplyType: string | null; prices: NonNullable<PriceTable> };

/**
 * 집 찾기가 없는 공고에서 고르게 할 구간별 금액. 구간이 없거나 집 찾기가 있으면 null.
 * 금액을 하나도 모르는 구간이 있어도 고르게 하지 않는다.
 */
export function tierPriceTables(
  detail: HousingDetail,
  tiers: PriceTier[],
): TierPriceTable[] | null {
  if (!tiers.length) return null;
  const locations = detail.locations ?? [];
  const choices = [
    { supplyType: null, places: mergeTieredUnits(locations) },
    ...tiers.map(({ supplyType }) => ({
      supplyType,
      places: placesInTier(locations, supplyType),
    })),
  ];
  const tables = choices.flatMap(({ supplyType, places }) => {
    const prices = areaPrices(detail, places);
    return prices ? [{ supplyType, prices }] : [];
  });
  return tables.length === choices.length ? tables : null;
}
