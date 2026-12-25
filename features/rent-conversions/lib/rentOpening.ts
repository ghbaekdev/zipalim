import type { HousingLocation } from '../../../entities/housing-notices/model/housingDetail';
import type { RentOpening } from '../model/rentConversion';
import { toUnitOption } from './toRentConversion.ts';

/** 보는 사람의 공급 유형이나 소득 구간의 집이 있는 첫 단지와 그 주택형. 없으면 null */
export function rentOpening(
  locations: HousingLocation[],
  /** 공고문의 유형 이름 그대로 */
  supplyTypes: string[],
): RentOpening | null {
  for (const { name, units } of locations)
    for (const unit of units) {
      const option = supplyTypes.includes(unit.supplyType) ? toUnitOption(unit) : null;
      if (option) return { placeName: name, unitKey: option.key };
    }
  return null;
}
