import type { MapUnit } from '../model/types';

const MANWON = 10_000;

/** 청약홈 '084.9543A'와 공고문 '84A', '84A-1'을 같은 주택형으로 본다. */
const typeKey = (name: string) =>
  name
    .trim()
    .replace(/^0*(\d+)(\.\d+)?/, '$1')
    .replace(/-\d+$/, '');

/** 만원 아래를 버린다. 공고의 최저가는 만원 단위로 온다. */
const toManwon = (krw: number) => Math.floor(krw / MANWON);

/**
 * 청약홈 집은 주택형마다 최고가만 있어, 공고문을 정리한 집에서 주택형별 최저가를 찾아 붙인다.
 * 공고의 최저가가 어느 주택형의 것인지 모르면 최고가가 가장 낮은 주택형의 것으로 본다.
 */
export function withLowestPrices(
  units: MapUnit[],
  organized: Pick<MapUnit, 'houseType' | 'salePriceKrw'>[],
  noticeLowestKrw: number | null,
): MapUnit[] {
  const lowest = new Map<string, number>();
  for (const { houseType, salePriceKrw } of organized) {
    if (salePriceKrw === null) continue;
    const key = typeKey(houseType);
    lowest.set(key, Math.min(salePriceKrw, lowest.get(key) ?? salePriceKrw));
  }
  const priced = units.map((unit) => {
    const own = lowest.get(typeKey(unit.houseType));
    return own === undefined ? unit : { ...unit, minSalePriceKrw: own };
  });
  const known = priced.flatMap((unit) => unit.minSalePriceKrw ?? unit.salePriceKrw ?? []);
  if (noticeLowestKrw === null || !known.length) return priced;
  if (toManwon(noticeLowestKrw) >= toManwon(Math.min(...known))) return priced;

  const tops = priced.flatMap(({ salePriceKrw }) => salePriceKrw ?? []);
  if (!tops.length) return priced;
  const cheapest = priced.findIndex(({ salePriceKrw }) => salePriceKrw === Math.min(...tops));
  return priced.map((unit, index) =>
    index === cheapest ? { ...unit, minSalePriceKrw: noticeLowestKrw } : unit,
  );
}
