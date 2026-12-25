import { ApplicationStatus } from '../model/applicationStatus.ts';
import type { HousingFacts } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomePdfStatus } from '../model/myhomeCatalog.ts';

type Facts = Pick<HousingFacts, 'application'>;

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

export function housingApplicationStatus(
  notice: MyhomeCatalogItem,
  facts: Facts | null | undefined,
  now: number,
) {
  const { opensAt, closesAt } = housingApplicationPeriod(notice, facts);
  if (closesAt !== null && now > closesAt) return ApplicationStatus.CLOSED;
  if (opensAt !== null && now < opensAt) return ApplicationStatus.UPCOMING;
  if (opensAt !== null && closesAt !== null) return ApplicationStatus.OPEN;
  return ApplicationStatus.UNKNOWN;
}
