/** 혜택 금액을 억·만원 단위로 줄인다. */
export function formatBenefitAmount(n: number): string {
  return n >= 100_000_000
    ? `${(n / 100_000_000).toLocaleString(undefined, { maximumFractionDigits: 1 })}억원`
    : `${Math.round(n / 10_000).toLocaleString()}만원`;
}
