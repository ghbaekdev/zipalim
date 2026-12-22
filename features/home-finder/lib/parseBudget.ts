import { PRICE_RULES, PriceBasis } from '../model/homeFinder.ts';

/** 예산 글자를 원으로 바꾼다. 전세는 억원이라 쉼표가 소수점이고, 월세는 만원이라 천 단위 구분이다. */
export function parseBudget(
  text: string,
  basis: PriceBasis,
): { maxKrw: number | null; invalid: boolean } {
  const value = text.trim().replaceAll(',', basis === PriceBasis.DEPOSIT ? '.' : '');
  if (!value) return { maxKrw: null, invalid: false };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(value)) return { maxKrw: null, invalid: true };
  const maxKrw = Math.round(Number(value) * PRICE_RULES[basis].unitKrw);
  return { maxKrw: maxKrw || null, invalid: false };
}

/** 입력칸에 다시 넣을 글자 */
export const budgetText = (maxKrw: number | null, basis: PriceBasis) =>
  maxKrw === null ? '' : String(maxKrw / PRICE_RULES[basis].unitKrw);
