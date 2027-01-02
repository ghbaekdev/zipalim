const SHORT_SIDO: Record<string, string> = {
  서울특별시: '서울',
  부산광역시: '부산',
  대구광역시: '대구',
  인천광역시: '인천',
  대전광역시: '대전',
  울산광역시: '울산',
  세종특별자치시: '세종',
  경기도: '경기',
  강원특별자치도: '강원',
  충청북도: '충북',
  충청남도: '충남',
  전북특별자치도: '전북',
  전남광주통합특별시: '전남광주',
  경상북도: '경북',
  경상남도: '경남',
  제주특별자치도: '제주',
};

/** '서울특별시 동작구 외 2곳' → '서울 동작구 외 2곳'. 모르는 시·도는 그대로 둔다. */
export function shortRegion(location: string) {
  const [sido, ...rest] = location.split(' ');
  return [SHORT_SIDO[sido] ?? sido, ...rest].join(' ');
}
