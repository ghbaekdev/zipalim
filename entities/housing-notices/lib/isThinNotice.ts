import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { isEnded, noticeState } from './noticeState.ts';

/**
 * 신청이 끝났고 정리한 공고문도 없어 제목과 기간만 남은 공고. 검색에 내지 않는다.
 * 상세를 읽지 못했을 때는 정리한 공고까지 검색에서 빠지지 않게 false로 둔다.
 */
export function isThinNotice({
  notice,
  facts,
  loadFailed,
  now,
}: {
  notice: MyhomeCatalogItem;
  /** 지금 원문으로 정리한 값. 정리하지 않았으면 undefined */
  facts: HousingFacts | undefined;
  loadFailed: boolean;
  now: number;
}) {
  if (facts || loadFailed) return false;
  return isEnded(noticeState({ notice, detail: null, loadFailed, now }));
}
