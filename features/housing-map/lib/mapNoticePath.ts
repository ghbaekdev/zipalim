import { emptyMapFilters, toMapSearch } from './mapSearchParams.ts';

/** 지도 화면에서 이 공고를 여는 경로. 보던 사람의 필터는 담지 않는다. */
export function mapNoticePath(key: string, place: number | null = null): string {
  return `/map?${toMapSearch(emptyMapFilters, { notice: key, place })}`;
}
