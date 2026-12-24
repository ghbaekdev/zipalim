import { mergeTieredUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import type {
  HousingFacts,
  HousingLocation,
} from '../../../entities/housing-notices/model/housingDetail';
import { FinderMode, priceBasis } from '../model/homeFinder.ts';
import { finderPlan } from './supplyGroups.ts';
import { toFinderHomes } from './toFinderHomes.ts';

/** 집 찾기가 공급 유형부터 고르게 하는 공고. 가장 낮은 금액이 다른 유형의 것일 수 있다. */
export function isSplitBySupply(
  { targetGroups, tenure }: Pick<HousingFacts, 'targetGroups' | 'tenure'>,
  places: HousingLocation[],
) {
  const homes = toFinderHomes(mergeTieredUnits(places), []);
  return finderPlan(homes, targetGroups, priceBasis(tenure)).mode === FinderMode.SUPPLY;
}
