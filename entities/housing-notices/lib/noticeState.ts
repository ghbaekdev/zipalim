import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import { ApplicationStatus } from '../model/applicationStatus.ts';
import type { HousingDetail } from '../model/housingDetail';
import { HousingSectionId } from '../model/housingDetail.ts';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';
import { MyhomeKind } from '../model/types.ts';
import {
  housingApplicationDates,
  housingApplicationStatus,
  lacksDeadline,
} from './housingApplicationPeriod.ts';
import { isCapitalArea, isHousingDetailTarget, UNDATED_DAYS } from './isHousingDetailTarget.ts';

/** 공고 상세 화면이 어떤 모습이어야 하는지 */
export const NoticeState = {
  ACTIVE: 'active',
  PREPARING: 'preparing',
  /** 수도권 밖 임대라 정리하지 않는다. */
  NOT_COVERED: 'notCovered',
  /** 원문을 구할 수 없거나 정리할 때가 지나, 정리한다고도 하지 않는다고도 말할 수 없다. */
  CHECK_OFFICIAL: 'checkOfficial',
  LOAD_FAILED: 'loadFailed',
  CANCELLED: 'cancelled',
  CORRECTING: 'correcting',
  CLOSED: 'closed',
  LIKELY_CLOSED: 'likelyClosed',
} as const;
export type NoticeState = (typeof NoticeState)[keyof typeof NoticeState];

type EndedState = typeof NoticeState.CLOSED | typeof NoticeState.LIKELY_CLOSED;

/** 신청이 끝났거나 끝났을 가능성이 큰 공고 */
export function isEnded(state: NoticeState): state is EndedState {
  return state === NoticeState.CLOSED || state === NoticeState.LIKELY_CLOSED;
}

const ROLLING_WORD = '선착순';
const ROLLING_SECTIONS: HousingSectionId[] = [
  HousingSectionId.SCHEDULE,
  HousingSectionId.HOW_TO_APPLY,
];

/** 마감일 없이 선착순으로 받는 공고. 공고문을 정리한 상세가 있어야 확인할 수 있다. */
export function isRollingNotice(notice: MyhomeCatalogItem, detail?: HousingDetail | null) {
  if (!detail || !lacksDeadline(detail.facts)) return false;
  const sections = detail.sections.filter(({ id }) => ROLLING_SECTIONS.includes(id));
  return JSON.stringify([notice.title, notice.supplyType, sections]).includes(ROLLING_WORD);
}

function isLikelyClosed(
  notice: MyhomeCatalogItem,
  detail: HousingDetail | null | undefined,
  now: number,
) {
  const { opensAt, closesAt } = housingApplicationDates(notice, detail?.facts);
  if (opensAt || closesAt || !notice.announceDate) return false;
  const age = Date.parse(koreanToday(now)) - Date.parse(notice.announceDate);
  return age > UNDATED_DAYS * DAY_MS && !isRollingNotice(notice, detail);
}

/** 공고문을 찾지 못했거나 자동으로 확인하지 않는 공고. FAILED는 동기화할 때마다 다시 확인한다. */
const withoutDocument: MyhomePdfStatus[] = [MyhomePdfStatus.UNAVAILABLE, MyhomePdfStatus.MANUAL];

export function noticeState({
  notice,
  detail,
  loadFailed,
  now,
}: {
  notice: MyhomeCatalogItem;
  detail: HousingDetail | null | undefined;
  loadFailed: boolean;
  now: number;
}): NoticeState {
  if (notice.pdfStatus === MyhomePdfStatus.CANCELLED) return NoticeState.CANCELLED;
  if (notice.pdfStatus === MyhomePdfStatus.CORRECTION_PENDING) return NoticeState.CORRECTING;
  if (housingApplicationStatus(notice, detail?.facts, now) === ApplicationStatus.CLOSED)
    return NoticeState.CLOSED;
  if (isLikelyClosed(notice, detail, now)) return NoticeState.LIKELY_CLOSED;
  if (loadFailed) return NoticeState.LOAD_FAILED;
  if (detail) return NoticeState.ACTIVE;
  if (notice.kind !== MyhomeKind.SALE && !isCapitalArea(notice)) return NoticeState.NOT_COVERED;
  return isHousingDetailTarget(notice, null, now) && !withoutDocument.includes(notice.pdfStatus)
    ? NoticeState.PREPARING
    : NoticeState.CHECK_OFFICIAL;
}
