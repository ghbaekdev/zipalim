import type {
  ConversionTerms,
  ConvertibleUnit,
} from '../../../entities/housing-notices/lib/convertRent';
import { convertedRent } from '../../../entities/housing-notices/lib/convertRent.ts';
import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';
import type { Loan, MonthlyCost } from '../model/rentConversion';

/** 기본 조건과 바꾼 조건에서 매달 내는 돈. 이자는 만기일시상환으로 본다. */
export function compareRent(
  unit: ConvertibleUnit,
  terms: ConversionTerms,
  depositKrw: number,
  loan: Loan | null,
) {
  const costAt = (deposit: number): MonthlyCost => {
    const rentKrw = convertedRent(unit, terms, deposit);
    const interestKrw = loan
      ? Math.round((Math.max(0, deposit - loan.cashKrw) * loan.ratePercent) / 1200)
      : 0;
    return { rentKrw, interestKrw, totalKrw: rentKrw + interestKrw };
  };
  const base = costAt(unit.depositKrw);
  const changed = costAt(depositKrw);
  const saved = base.totalKrw - changed.totalKrw;
  const subject = loan ? '매달 내는 돈이' : '월세가';
  const headline =
    depositKrw === unit.depositKrw
      ? '보증금을 움직여 비교해 보세요'
      : saved === 0
        ? `${subject} 같아요`
        : `${subject} ${formatKrw(Math.abs(saved))} ${saved > 0 ? '줄어요' : '늘어요'}`;
  return { base, changed, headline };
}
