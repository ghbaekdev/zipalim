/** Muse가 제출한 JSON의 값을 검사할 때 함께 쓰는 판정. 어떤 값을 받아도 예외를 던지지 않는다. */

export type Json = Record<string, unknown>;

export const isRecord = (value: unknown): value is Json =>
  value !== null && typeof value === 'object' && !Array.isArray(value);
export const record = (value: unknown): Json => (isRecord(value) ? value : {});
export const isText = (value: unknown): value is string =>
  typeof value === 'string' && value.trim().length > 0;
export const isCount = (value: unknown, max: number) =>
  value === null ||
  (typeof value === 'number' && Number.isInteger(value) && value >= 0 && value <= max);
export const isWon = (value: unknown) => isCount(value, 5_000_000_000);

/** 가구원 수별 월 소득 표의 키와 금액 */
export const isHouseholdSize = (key: string) => /^[1-9]$/.test(key);
export const isMonthlyIncome = (value: unknown): value is number =>
  typeof value === 'number' && Number.isInteger(value) && value >= 500_000 && value <= 40_000_000;

/** 한국 시각 YYYY-MM-DD 또는 YYYY-MM-DDTHH:mm */
export function isDate(value: unknown): value is string {
  if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}(T([01]\d|2[0-3]):[0-5]\d)?$/.test(value))
    return false;
  const day = value.slice(0, 10);
  const parsed = new Date(`${day}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().startsWith(day);
}

/** 한쪽에 시각이 없으면 그날 하루 전체로 보고 날짜만 비교한다. */
export function isLater(date: string, other: string) {
  const length = Math.min(date.length, other.length);
  return date.slice(0, length) > other.slice(0, length);
}
