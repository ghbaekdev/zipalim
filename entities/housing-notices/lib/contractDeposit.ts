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

/** 계약금 비율. 보증금 비율을 고를 수 있으면 계약금도 갈리므로 한 금액으로 적지 않게 null */
export function contractDepositPercent(
  brief: Pick<HousingBrief, 'contractDepositPercent' | 'depositOptions'> | null,
): HousingBrief['contractDepositPercent'] {
  return brief && !brief.depositOptions.length ? brief.contractDepositPercent : null;
}
