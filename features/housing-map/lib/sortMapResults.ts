import type { MapListNotice } from '../model/types.ts';
import { MapNoticeStatus } from '../model/types.ts';

export const MapSort = { DEADLINE: 'deadline', LATEST: 'latest' } as const;
export type MapSort = (typeof MapSort)[keyof typeof MapSort];

/** 날짜를 모르는 공고는 뒤로 보낸다. */
const LAST = '9999-12-31';
const FIRST = '0000-01-01';

type SortNotice = Pick<MapListNotice, 'status' | 'opensOn' | 'closesOn'>;

const isClosed = (notice: SortNotice) => notice.status === MapNoticeStatus.CLOSED;

/** 마감 임박순. 접수 종료 공고는 뒤로 보내고, 그 안에서는 최근에 마감한 공고가 앞이다. */
function byDeadline(a: SortNotice, b: SortNotice) {
  if (isClosed(a) !== isClosed(b)) return isClosed(a) ? 1 : -1;
  if (isClosed(a)) return (b.closesOn ?? FIRST).localeCompare(a.closesOn ?? FIRST);
  return (a.closesOn ?? LAST).localeCompare(b.closesOn ?? LAST);
}

/**
 * 마감 임박순: 마감일이 이른 순서(접수 종료는 최근 마감순으로 뒤에). 최신순: 접수 시작일이 늦은 순서.
 * 같으면 원래 순서를 지킨다.
 */
export function sortMapResults<T extends { notice: SortNotice }>(entries: T[], sort: MapSort): T[] {
  return entries.toSorted((a, b) =>
    sort === MapSort.DEADLINE
      ? byDeadline(a.notice, b.notice)
      : (b.notice.opensOn ?? FIRST).localeCompare(a.notice.opensOn ?? FIRST),
  );
}
