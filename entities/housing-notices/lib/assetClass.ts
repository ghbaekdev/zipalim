/** 자산 기준을 나누는 대상 계층 */
export const AssetClass = {
  STUDENT: '대학생',
  YOUTH: '청년',
  NEWLYWED: '신혼부부',
  SENIOR: '고령자',
} as const;
export type AssetClass = (typeof AssetClass)[keyof typeof AssetClass];

/** 계층 이름이 들어 있지만 그 계층을 가리키지 않는 말 */
const notClasses =
  /자립준비\s*청년|행복\s*주택\s*\(청년\)|(?:청년|신혼부부)\s*(?:안심\s*주택|매입\s*임대|전세\s*임대|주택)/g;

/**
 * 구간 이름에 분명히 적힌 계층. '신혼부부 외'처럼 빼는 말이 있으면 알 수 없다고 보고,
 * '신혼부부·일반공급'처럼 누구나 신청하는 유형도 적었으면 그 계층만의 구간이 아니다.
 */
export function labelClasses(label: string): AssetClass[] {
  if (/외|일반공급|생애최초/.test(label)) return [];
  const named = label.replace(notClasses, '');
  return Object.values(AssetClass).filter((assetClass) => named.includes(assetClass));
}
