import type { HousingFacts } from '../model/housingDetail';
import { HOUSING_DETAIL_SCHEMA, HousingTenure } from '../model/housingDetail.ts';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { currentHousingDetail } from './currentHousingDetail.ts';
import { housingApplicationPeriod } from './housingApplicationPeriod.ts';
import { housingDocumentVersion } from './housingDocuments.ts';
import { isCapitalArea, isHousingDetailTarget } from './isHousingDetailTarget.ts';

const DEFAULT_DAILY_LIMIT = 30;
export const HOUSING_MAX_REJECTIONS = 3;

export const SubmissionOutcome = {
  ACCEPT: 'accept',
  PUBLISHED: 'published',
  CLOSED: 'closed',
  STALE: 'stale',
} as const;
export type SubmissionOutcome = (typeof SubmissionOutcome)[keyof typeof SubmissionOutcome];

/**
 * schema_version이 없으면(마이그레이션 전) 1로 본다.
 * 위치 열(`first_location`, `unresolved`, `tenure`)과 `brief_lead`는 게시된 상세를 읽을 때만 있고,
 * 시각은 상세의 `organized_at`과 제출 기록의 `submitted_at`이다.
 */
export type DocumentRow = {
  notice_slug: string;
  document_version: string;
  schema_version?: number;
  /** `result->locations->0`. 비어 있으면 null */
  first_location?: unknown;
  unresolved?: unknown;
  tenure?: unknown;
  /** `result->brief->lead`. `brief`가 없으면 null */
  brief_lead?: unknown;
  /** 게시된 상세의 값. 접수가 끝난 공고를 다시 정리하지 않는 데 쓴다. */
  facts?: Pick<HousingFacts, 'application'>;
  organized_at?: string;
  submitted_at?: string;
};

const isCurrentSchema = (row: DocumentRow) => (row.schema_version ?? 1) === HOUSING_DETAIL_SCHEMA;

/**
 * 지금 검사(checkHousingDetail)라면 받지 않았을 빈 위치. 분양은 늘 단지가 있고,
 * 임대는 이유를 unresolved에 적었을 때만 비울 수 있다. 위치 열을 읽지 않은 행은 판단하지 않는다.
 */
const lacksLocations = (row: DocumentRow) =>
  row.first_location === null &&
  (row.tenure === HousingTenure.SALE ||
    !Array.isArray(row.unresolved) ||
    row.unresolved.length === 0);

/** 하루 게시 상한. 환경 변수 값이 양의 정수면 그 값, 아니면 기본값이다. */
export function housingDailyLimit(env?: string) {
  const value = Number(env);
  return Number.isInteger(value) && value > 0 ? value : DEFAULT_DAILY_LIMIT;
}
type QueueInput = {
  notices: MyhomeCatalogItem[];
  details: DocumentRow[];
  rejections: DocumentRow[];
  now: number;
};

/** 상세를 넘기면 그 상세를 게시한 뒤의 거절만 센다. 시각을 모르는 행은 센다. */
export function countRejections(
  notice: MyhomeCatalogItem,
  rejections: DocumentRow[],
  detail?: DocumentRow,
) {
  const version = housingDocumentVersion(notice);
  const published = detail?.organized_at;
  return rejections.filter(
    (row) =>
      row.notice_slug === notice.slug &&
      row.document_version === version &&
      isCurrentSchema(row) &&
      !(published && row.submitted_at && Date.parse(row.submitted_at) <= Date.parse(published)),
  ).length;
}

export function findDetail(notice: MyhomeCatalogItem, details: DocumentRow[]) {
  return currentHousingDetail(
    notice,
    details.find((row) => row.notice_slug === notice.slug),
  );
}

/**
 * 현재 원문이고 현재 규격인 상세만. 옛 규격이거나 `brief`가 없는 상세는 화면에는 남지만 다시 정리 대상이다.
 * `brief_lead`를 읽지 않은 행은 `brief` 유무를 판단하지 않는다.
 */
function findCurrent(notice: MyhomeCatalogItem, details: DocumentRow[]) {
  const detail = findDetail(notice, details);
  return detail && isCurrentSchema(detail) && !lacksLocations(detail) && detail.brief_lead !== null
    ? detail
    : undefined;
}

export function pendingHousingNotices({ notices, details, rejections, now }: QueueInput) {
  return notices.filter((notice) => {
    const detail = findDetail(notice, details);
    return (
      housingDocumentVersion(notice) !== null &&
      // 게시판 공고의 카탈로그에는 접수 기간이 없을 수 있어, 게시된 상세가 있으면 그 기간을 먼저 본다.
      isHousingDetailTarget(notice, detail?.facts, now) &&
      !findCurrent(notice, details) &&
      countRejections(notice, rejections, detail) < HOUSING_MAX_REJECTIONS
    );
  });
}

export function selectHousingQueue({
  publishedToday,
  limit = housingDailyLimit() - publishedToday,
  ...input
}: QueueInput & { publishedToday: number; limit?: number }) {
  const deadline = (notice: MyhomeCatalogItem) =>
    housingApplicationPeriod(notice, findDetail(notice, input.details)?.facts).closesAt ??
    Number.MAX_SAFE_INTEGER;
  return pendingHousingNotices(input)
    .sort(
      // 상세가 아예 없는 공고가 먼저, 옛 규격 재정리는 그 뒤. 수도권 밖 분양은 임대가 밀리지 않도록 뒤에 세운다.
      (a, b) =>
        Number(Boolean(findDetail(a, input.details))) -
          Number(Boolean(findDetail(b, input.details))) ||
        Number(isCapitalArea(b)) - Number(isCapitalArea(a)) ||
        deadline(a) - deadline(b),
    )
    .slice(0, Math.max(0, limit));
}

/** documentVersion은 결과를 쓸 때 읽은 원문 버전이다. 그 사이 원문이 바뀌었으면 받지 않는다. */
export function submissionOutcome(
  input: QueueInput,
  slug: string,
  documentVersion: unknown,
): SubmissionOutcome {
  const notice = input.notices.find((item) => item.slug === slug);
  const version = notice && housingDocumentVersion(notice);
  if (!notice || !version) return SubmissionOutcome.CLOSED;
  if (documentVersion !== version) return SubmissionOutcome.STALE;
  if (findCurrent(notice, input.details)) return SubmissionOutcome.PUBLISHED;
  return pendingHousingNotices(input).some((item) => item.slug === slug)
    ? SubmissionOutcome.ACCEPT
    : SubmissionOutcome.CLOSED;
}
