import { noticePrices, PriceLabel } from './noticePrices.ts';

/** 목록에 쓰는 가장 낮은 금액 한 줄. '보증금 5,000만원부터 · 월 25만원부터'. 하나도 모르면 null */
export function noticePriceText(
  ...[tenure, costs, places]: Parameters<typeof noticePrices>
): string | null {
  const parts = noticePrices(tenure, costs, places).map(
    ({ label, amount }) => `${label === PriceLabel.RENT ? '월' : label} ${amount}`,
  );
  return parts.join(' · ') || null;
}
