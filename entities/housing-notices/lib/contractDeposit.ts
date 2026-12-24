import type { HousingBrief } from '../model/housingDetail';
import { formatKrw } from './formatHousingFacts.ts';

const MANWON = 10_000;

/** 계약할 때 내는 돈. 만원에서 반올림한다. 금액이나 비율을 모르거나 1만원이 안 되면 null */
export function contractDeposit(
  priceKrw: number | null,
  percent: HousingBrief['contractDepositPercent'],
): string | null {
  if (priceKrw === null || !percent) return null;
  const amount = (priceKrw * percent.value) / 100;
  // 저장된 JSON에 비율이 빠져 NaN이 되어도 적지 않는다.
  if (!(amount >= MANWON)) return null;
  return `계약금 약 ${formatKrw(Math.round(amount / MANWON) * MANWON)}`;
}
