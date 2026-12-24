import type { FinderHome, HomeChange, HomeFilters, PriceBasis } from '../model/homeFinder';
import { ChangeKind, MOVE_IN_LABELS, PRICE_RULES, priceLabel } from '../model/homeFinder.ts';
import { filterHomes } from './filterHomes.ts';
import { sortedPrices } from './sortedPrices.ts';

/** 맞는 집이 없을 때, 조건 하나만 바꿔 집이 나오는 방법. 집이 있으면 비운다. */
export function suggestChanges(
  homes: FinderHome[],
  filters: HomeFilters,
  basis: PriceBasis,
): HomeChange[] {
  if (filterHomes(homes, filters, basis).length) return [];
  const { name, emptyRaise } = PRICE_RULES[basis];
  const { maxKrw } = filters;
  const changes = [
    {
      kind: ChangeKind.REGION,
      label: '지역을 전체로 넓히기',
      filters: { ...filters, regions: [] },
    },
    { kind: ChangeKind.AREA, label: '면적을 전체로 넓히기', filters: { ...filters, area: null } },
    {
      kind: ChangeKind.SUPPLY,
      label: '공급 유형을 전체로 넓히기',
      filters: { ...filters, supplies: [] },
    },
    {
      kind: ChangeKind.MOVE_IN,
      label: '입주 시기를 전체로 넓히기',
      filters: { ...filters, moveIn: null },
    },
    {
      kind: ChangeKind.BUDGET,
      label: `${name} ${emptyRaise.label} 올리기`,
      filters: { ...filters, maxKrw: maxKrw === null ? null : maxKrw + emptyRaise.krw },
    },
  ];
  return changes
    .map((change) => ({ ...change, count: filterHomes(homes, change.filters, basis).length }))
    .filter(({ count }) => count > 0);
}

/** 예산을 조금 올리면 늘어나는 집 수. 예산이나 지금 결과가 없거나 늘지 않으면 null */
export function raiseBudget(
  homes: FinderHome[],
  filters: HomeFilters,
  basis: PriceBasis,
): { maxKrw: number; added: number } | null {
  const found = filterHomes(homes, filters, basis).length;
  if (filters.maxKrw === null || !found) return null;
  const maxKrw = filters.maxKrw + PRICE_RULES[basis].raise.krw;
  const added = filterHomes(homes, { ...filters, maxKrw }, basis).length - found;
  return added > 0 ? { maxKrw, added } : null;
}

/** 예산이 고른 구분의 최저 금액보다 낮으면 그 금액을 알리는 문장. 아니면 null */
export function cheapestHint(
  homes: FinderHome[],
  { maxKrw, supplies, moveIn }: HomeFilters,
  basis: PriceBasis,
  /** 먼저 고른 유형 묶음의 이름 */
  groupLabel: string | null,
): string | null {
  const inDivision = { maxKrw: null, area: null, regions: [], supplies, moveIn };
  const [cheapest] = sortedPrices(filterHomes(homes, inDivision, basis), basis);
  if (maxKrw === null || cheapest === undefined || cheapest <= maxKrw) return null;
  const supply = supplies.length > 1 ? '고른 유형' : supplies[0];
  const division = [groupLabel, moveIn && MOVE_IN_LABELS[moveIn], supply].filter(Boolean);
  return `이 공고의 ${[...division, '집'].join(' ')}은 ${priceLabel(cheapest, basis)}부터예요. 예산을 올려 보세요.`;
}
