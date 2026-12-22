import { PriceBasis } from '../model/homeFinder.ts';

const UNIT_KRW = { [PriceBasis.DEPOSIT]: 100_000_000, [PriceBasis.RENT]: 10_000 };

/** 예산 글자를 원으로 바꾼다. 전세는 억원이라 쉼표가 소수점이고, 월세는 만원이라 천 단위 구분이다. */
export function parseBudget(
  text: string,
  basis: PriceBasis,
): { maxKrw: number | null; invalid: boolean } {
  const value = text.trim().replaceAll(',', basis === PriceBasis.DEPOSIT ? '.' : '');
  if (!value) return { maxKrw: null, invalid: false };
  if (!/^(\d+\.?\d*|\.\d+)$/.test(value)) return { maxKrw: null, invalid: true };
  return { maxKrw: Math.round(Number(value) * UNIT_KRW[basis]) || null, invalid: false };
}
