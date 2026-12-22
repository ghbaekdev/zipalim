import type { AreaBand, FinderHome } from '../model/homeFinder';

/** 원룸 위주 공고와 가족형 공고는 나누는 경계가 다르다. */
const SMALL_MAX = 60;
const SMALL_EDGES = [20, 30, 40];
const FAMILY_EDGES = [40, 60, 85];

/** 집이 있는 면적 구간. 하나뿐이면 고를 것이 없어 비운다. */
export function areaBands(homes: Pick<FinderHome, 'exclusiveAreaM2'>[]): AreaBand[] {
  const areas = homes.flatMap(({ exclusiveAreaM2 }) => exclusiveAreaM2 ?? []);
  const edges = Math.max(...areas) <= SMALL_MAX ? SMALL_EDGES : FAMILY_EDGES;
  const bands = [0, ...edges]
    .map((min, index) => ({ id: String(min), min, max: edges[index] ?? Infinity }))
    .map((band) => ({ ...band, label: bandLabel(band) }))
    .filter(({ min, max }) => areas.some((area) => area >= min && area < max));
  return bands.length > 1 ? bands : [];
}

function bandLabel({ min, max }: Pick<AreaBand, 'min' | 'max'>) {
  if (!min) return `${max}㎡ 미만`;
  return max === Infinity ? `${min}㎡ 이상` : `${min}~${max}㎡`;
}
