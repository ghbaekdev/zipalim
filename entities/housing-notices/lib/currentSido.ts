/** 이름이 바뀐 시·도. 공고문은 옛 이름을 쓰기도 한다. */
const renamed: Record<string, string> = {
  강원도: '강원특별자치도',
  전라북도: '전북특별자치도',
  전라남도: '전남광주통합특별시',
  광주광역시: '전남광주통합특별시',
};

/** 공고에 적힌 시·도 → data/regions.json의 이름. 모르는 이름은 그대로 둔다. */
export function currentSido(written: string) {
  return renamed[written] ?? written;
}
