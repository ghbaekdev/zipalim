import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { isEnded, NoticeState, noticeState } from './noticeState.ts';

/**
 * 정리한 공고문이 없어 제목과 기간만 남은 공고. 검색에 내지 않고, 정리되면 다시 낸다.
 * 상세를 읽지 못했을 때는 정리한 공고까지 검색에서 빠지지 않게 false로 둔다.
 */
export function isThinNotice({
  notice,
  facts,
  organizedBefore,
  loadFailed,
  now,
}: {
  notice: MyhomeCatalogItem;
  /** 지금 원문으로 정리한 값. 정리하지 않았으면 undefined */
  facts: HousingFacts | undefined;
  /** 정정 전 원문이라도 정리한 적이 있는지. 다시 정리하는 며칠 동안 검색에서 빠졌다 들어오지 않게 한다. */
  organizedBefore: boolean;
  loadFailed: boolean;
  now: number;
}) {
  if (facts || loadFailed) return false;
  if (!organizedBefore) return true;
  const state = noticeState({ notice, detail: null, loadFailed, now });
  return isEnded(state) || state === NoticeState.CANCELLED;
}
