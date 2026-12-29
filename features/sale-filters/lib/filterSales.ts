import type { SaleListItem } from '@/entities/sale-notices/model/types';

import { SaleStatus } from '../../../entities/sale-notices/model/types.ts';
import { SaleSort } from './saleSearchParams.ts';

/** 빈 문자열은 거르지 않는다는 뜻이다. 상태만 비어 있으면 마감한 공고를 뺀다. */
type Filters = {
  query: string;
  region: string;
  kind: string;
  status: string;
  newlywedOnly: boolean;
  sort: string;
};

/** 띄어 쓴 검색어가 순서와 상관없이 모두 들어 있는지 */
function hasEveryTerm(fields: string[], terms: string[]) {
  const text = fields.join(' ').replaceAll('|', ' ').toLocaleLowerCase('ko');
  return terms.every((term) => text.includes(term));
}

export function filterSales(items: SaleListItem[], filters: Filters) {
  const terms = filters.query.toLocaleLowerCase('ko').split(/\s+/).filter(Boolean);
  const closed = filters.status === SaleStatus.CLOSED;
  return items
    .filter(
      (item) =>
        (filters.status ? item.status === filters.status : item.status !== SaleStatus.CLOSED) &&
        (!filters.region || item.regions.some((region) => region.startsWith(filters.region))) &&
        (!filters.kind || item.kind === filters.kind) &&
        (!filters.newlywedOnly || item.hasNewlywedUnits) &&
        hasEveryTerm([item.title, item.kind, item.location, ...item.regions], terms),
    )
    .toSorted((a, b) => {
      if (filters.sort !== SaleSort.DEADLINE)
        return (b.announceDate ?? '').localeCompare(a.announceDate ?? '');
      // 마감한 공고는 마감일에 가까운 것이 가장 최근에 끝난 공고다.
      return closed
        ? (b.closesOn ?? '').localeCompare(a.closesOn ?? '')
        : (a.closesOn ?? '9999').localeCompare(b.closesOn ?? '9999');
    });
}
