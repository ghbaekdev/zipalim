const MAX_RATE = 20;

/** 만원 단위로 적은 금액을 원으로 읽는다. 읽을 수 없으면 null */
export function parseManwon(text: string) {
  const digits = text.replace(/[,\s]/g, '');
  return /^\d{1,7}$/.test(digits) ? Number(digits) * 10_000 : null;
}

/** 0~20 사이의 연이율(%). 소수점을 쉼표로 적어도 읽는다. 읽을 수 없으면 null */
export function parseRate(text: string) {
  const value = text.trim().replace(',', '.');
  if (!/^\d+\.?\d*$/.test(value)) return null;
  return Number(value) <= MAX_RATE ? Number(value) : null;
}
