import { DAY_MS } from '../../../shared/lib/calendarDate.ts';
import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import { ApplicationStatus } from '../model/applicationStatus.ts';
import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';

type Facts = Pick<HousingFacts, 'application'>;

/** 마감을 모르는 공고를 접수 중으로 볼 수 있는 공고일 이후 날수 */
const UNDATED_DAYS = 60;

/** 공고일부터 60일이 지났는지. 날짜끼리 비교하도록 한국 날짜로 자른다. 공고일을 모르면 null */
export function isOldAnnouncement({ announceDate }: MyhomeCatalogItem, now: number) {
  if (!announceDate) return null;
  return Date.parse(koreanToday(now)) - Date.parse(announceDate) > UNDATED_DAYS * DAY_MS;
}

/** 한국 시각의 날짜나 날짜·시각을 밀리초로 바꾼다. 시각이 없으면 `defaultTime`이다. */
export function koreanTime(value: string | null | undefined, defaultTime: string) {
  if (!value) return null;
  const time = value.length === 10 ? `${value}T${defaultTime}` : `${value}:00`;
  const parsed = Date.parse(`${time}+09:00`);
  return Number.isNaN(parsed) ? null : parsed;
}

/** 공고문에서 정리한 기간을 먼저 쓰고, 없는 값은 카탈로그에서 채운다. */
export function housingApplicationDates(notice: MyhomeCatalogItem, facts?: Facts | null) {
  // 정정 중인 공고의 카탈로그 기간은 정정 전 값일 수 있다.
  const catalog = notice.pdfStatus === MyhomePdfStatus.CORRECTION_PENDING ? undefined : notice;
  return {
    opensAt: facts?.application.opensAt ?? catalog?.startsOn ?? null,
    closesAt: facts?.application.closesAt ?? catalog?.endsOn ?? null,
  };
}

/**
 * 지금 원문을 정리했는데 마감일이 없는 공고. 카탈로그의 마감일은 목록 게시 기한일 수 있어
 * 화면에 마감일로 쓰지 않는다.
 */
export function lacksDeadline(facts: Facts | null | undefined): facts is Facts {
  return facts != null && facts.application.closesAt === null;
}

export function housingApplicationPeriod(notice: MyhomeCatalogItem, facts?: Facts | null) {
  const { opensAt, closesAt } = housingApplicationDates(notice, facts);
  return {
    opensAt: koreanTime(opensAt, '00:00:00'),
    closesAt: koreanTime(closesAt, '23:59:59'),
  };
}

/**
 * 새 내용을 정리하지 못한 채 저장된 마감일이 지난 정정공고. 아직 읽지 않은 정정본은 마감일을
 * 미뤘을 수 있어, 한 번 확인했거나 오래돼 더 읽지 않을 때만 마감으로 본다.
 */
export function isClosedCorrection(notice: MyhomeCatalogItem, now: number) {
  if (notice.pdfStatus !== MyhomePdfStatus.CORRECTION_PENDING) return false;
  const closesAt = koreanTime(notice.endsOn, '23:59:59');
  if (closesAt === null || now <= closesAt) return false;
  return Boolean(notice.checkedAt) || isOldAnnouncement(notice, now) !== false;
}

export function housingApplicationStatus(
  notice: MyhomeCatalogItem,
  facts: Facts | null | undefined,
  now: number,
) {
  if (isClosedCorrection(notice, now)) return ApplicationStatus.CLOSED;
  const { opensAt, closesAt } = housingApplicationPeriod(notice, facts);
  if (closesAt !== null && now > closesAt) return ApplicationStatus.CLOSED;
  if (opensAt !== null && now < opensAt) return ApplicationStatus.UPCOMING;
  if (opensAt !== null && closesAt !== null) return ApplicationStatus.OPEN;
  return ApplicationStatus.UNKNOWN;
}
