import type { RentNote } from '@/features/housing-map/model/types';

import { mergeTieredUnits } from '../../../entities/housing-notices/lib/mergeTieredUnits.ts';
import type {
  HousingBrief,
  HousingFacts,
  HousingLocation,
} from '../../../entities/housing-notices/model/housingDetail';
import { toRentConversion } from '../../../features/rent-conversions/lib/toRentConversion.ts';
import { RentConversionKind } from '../../../features/rent-conversions/model/rentConversion.ts';
import { basicDepositPercent, depositChoices } from './depositChoices.ts';

/**
 * 지도에 적는 임대 금액의 기준. 상세처럼 비율을 고르는 공고가 먼저이고, 그다음이 이율로 바꾸는 공고다.
 * 바꿀 수 없거나 공고문에 말이 없으면 null
 */
export function rentNote(
  facts: HousingFacts,
  locations: HousingLocation[],
  options: HousingBrief['depositOptions'],
): RentNote | null {
  const places = mergeTieredUnits(locations);
  const choices = depositChoices(options, places);
  if (choices.length) {
    const basic = basicDepositPercent(options, places);
    const basis = basic === null ? '공고문의 기본 금액' : `보증금 ${basic}% 기준 금액`;
    const percents = choices.map(({ percent }) => `${percent}%`).join(', ');
    return { text: `${basis}이에요. 보증금은 ${percents} 중에 고를 수 있어요.`, calculator: false };
  }
  const conversion = toRentConversion({ facts, locations });
  if (!conversion || conversion.kind === RentConversionKind.BLOCKED) return null;
  return {
    text: '공고문의 기본 금액이에요. 보증금을 바꾸면 월세도 달라져요.',
    calculator: true,
  };
}
