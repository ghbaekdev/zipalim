const PROVINCE_ORDER = ['서울특별시', '경기도', '인천광역시'];

/** 수도권을 먼저, 나머지는 가나다순 */
export function compareProvince(a: string, b: string) {
  const rank = (value: string) => {
    const index = PROVINCE_ORDER.indexOf(value);
    return index === -1 ? PROVINCE_ORDER.length : index;
  };
  return rank(a) - rank(b) || a.localeCompare(b, 'ko');
}
