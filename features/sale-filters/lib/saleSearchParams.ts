import regions from '../../../data/regions.json' with { type: 'json' };
import { SaleKind, SaleStatus } from '../../../entities/sale-notices/model/types.ts';
import { parseSearchQuery } from '../../../shared/lib/parseSearchQuery.ts';

export const SaleSort = { LATEST: 'latest', DEADLINE: 'deadline' } as const;
export const NEWLYWED_ON = 'on';

export const saleProvinces = Object.keys(regions).sort((a, b) => a.localeCompare(b, 'ko'));
export const saleKinds: string[] = Object.values(SaleKind);
export const saleStatuses: string[] = [SaleStatus.UPCOMING, SaleStatus.OPEN, SaleStatus.CLOSED];

const allowed = {
  region: (value: string) => saleProvinces.includes(value),
  kind: (value: string) => saleKinds.includes(value),
  status: (value: string) => saleStatuses.includes(value),
  newlywed: (value: string) => value === NEWLYWED_ON,
  sort: (value: string) => value === SaleSort.DEADLINE,
};
export type SaleViewKey = keyof typeof allowed;
/** 목록의 내용이나 순서를 바꾸는 주소 값 */
export const saleViewKeys = ['q', ...Object.keys(allowed)];

/** 분양 목록 화면의 상태로 쓰는 값만 남긴다. 모르는 키와 값은 버린다. */
export function saleSearchParams(source: { get: (key: string) => string | null }) {
  const result = new URLSearchParams();
  const q = parseSearchQuery(source.get('q') ?? undefined);
  if (q) result.set('q', q);
  for (const key of Object.keys(allowed) as SaleViewKey[]) {
    const value = source.get(key);
    if (value && allowed[key](value)) result.set(key, value);
  }
  return result;
}
