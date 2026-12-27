import { formatKrw } from './describeMapNotice.ts';
import type { MapFilters } from './mapSearchParams.ts';

/** 필터 창의 구역. 칩을 누르면 그 구역으로 연다. */
export const MapFilterSection = {
  REGION: 'region',
  TENURE: 'tenure',
  STATUS: 'status',
  AREA: 'area',
  PRICE: 'price',
} as const;
export type MapFilterSection = (typeof MapFilterSection)[keyof typeof MapFilterSection];

/** 구역 요소의 id. 탭과 칩이 이 id로 구역을 찾아 옮긴다. */
export const filterSectionId = (section: MapFilterSection) => `map-filter-${section}`;

/** value는 주소 파라미터 `area`와 같은 'min-max' 꼴이다. */
export const AREA_PRESETS = [
  { value: '-40', label: '40㎡ 이하', pyeong: '12평 이하' },
  { value: '40-60', label: '40~60㎡', pyeong: '12~18평' },
  { value: '60-85', label: '60~85㎡', pyeong: '18~25평' },
  { value: '85-', label: '85㎡ 이상', pyeong: '25평 이상' },
];
const EOK = 100_000_000;
/** value는 주소 파라미터 `price`와 같은 'min-max' 꼴이고 원 단위다. */
export const PRICE_PRESETS = [
  { value: `-${7 * EOK}`, label: '7억 이하' },
  { value: `${7 * EOK}-${10 * EOK}`, label: '7~10억' },
  { value: `${10 * EOK}-${15 * EOK}`, label: '10~15억' },
  { value: `${15 * EOK}-`, label: '15억 이상' },
];

export const areaValue = ({ areaMin, areaMax }: Pick<MapFilters, 'areaMin' | 'areaMax'>) =>
  areaMin === null && areaMax === null ? '' : `${areaMin ?? ''}-${areaMax ?? ''}`;

export function areaLabel(value: string) {
  const preset = AREA_PRESETS.find((option) => option.value === value);
  if (preset) return preset.label;
  const [min, max] = value.split('-');
  return `${min || 0}~${max || ''}㎡`;
}

export const priceValue = ({ priceMin, priceMax }: Pick<MapFilters, 'priceMin' | 'priceMax'>) =>
  priceMin === null && priceMax === null ? '' : `${priceMin ?? ''}-${priceMax ?? ''}`;

/** 구간 이름. 주소로 들어온 다른 구간은 금액으로 적는다. */
export function priceLabel(value: string) {
  const preset = PRICE_PRESETS.find((option) => option.value === value);
  if (preset) return preset.label;
  const [min, max] = value.split('-');
  if (!max) return `${formatKrw(Number(min))} 이상`;
  if (!min) return `${formatKrw(Number(max))} 이하`;
  return `${formatKrw(Number(min))}~${formatKrw(Number(max))}`;
}
