import { labelClasses } from '../../../entities/housing-notices/lib/assetClass.ts';
import { mergeTieredUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import type {
  HousingFacts,
  HousingLocation,
} from '../../../entities/housing-notices/model/housingDetail';
import { FinderMode, priceBasis } from '../model/homeFinder.ts';
import { finderPlan, supplyNames } from './supplyGroups.ts';
import { toFinderHomes } from './toFinderHomes.ts';

/**
 * 가장 낮은 금액이 다른 공급 유형의 것일 수 있는 공고. 집 찾기가 유형부터 고르게 하거나,
 * '대학생·청년'처럼 묶은 이름이 있어 유형을 나누지 않아도 유형 이름의 계층이 서로 다르다.
 */
export function isSplitBySupply(
  { targetGroups, tenure }: Pick<HousingFacts, 'targetGroups' | 'tenure'>,
  places: HousingLocation[],
) {
  const homes = toFinderHomes(mergeTieredUnits(places), []);
  const { mode } = finderPlan(homes, targetGroups, priceBasis(tenure));
  if (mode === FinderMode.SUPPLY) return true;
  const classes = homes.flatMap(supplyNames).map((name) => labelClasses(name).join());
  return new Set(classes).size > 1;
}
