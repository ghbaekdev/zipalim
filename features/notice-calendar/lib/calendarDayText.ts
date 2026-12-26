const WEEKDAYS = ['일', '월', '화', '수', '목', '금', '토'];

/** 2026-12 → 2026년 12월 */
export function monthLabel(month: string) {
  const [year, number] = month.split('-').map(Number);
  return `${year}년 ${number}월`;
}

/** 2026-12-15 → 12월 15일 화요일 */
export function dayLabel(date: string) {
  const [year, month, day] = date.split('-').map(Number);
  const weekday = WEEKDAYS[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
  return `${month}월 ${day}일 ${weekday}요일`;
}
