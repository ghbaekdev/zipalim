import type { FinderHome, HomeChange, HomeFilters, PriceBasis } from '../model/homeFinder';
import { ChangeKind, PRICE_RULES } from '../model/homeFinder.ts';
import { filterHomes } from './filterHomes.ts';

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
