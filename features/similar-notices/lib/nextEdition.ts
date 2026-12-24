import type { HousingFacts } from '@/entities/housing-notices/model/housingDetail';
import type { MyhomeCatalogItem } from '@/entities/housing-notices/model/myhomeCatalog';

import { currentHousingDetail } from '../../../entities/housing-notices/lib/currentHousingDetail.ts';
import { housingApplicationDates } from '../../../entities/housing-notices/lib/housingApplicationPeriod.ts';
import { isOpenNotice } from './isOpenNotice.ts';

/** '(2026. 8. 21.)', "('26.12.18)", '(2026.12.21. 공고)' */
const DATE_IN_PARENS = /\(\s*['‘’]?\d{2,4}\s*\.\s*\d{1,2}\s*\.\s*\d{1,2}\s*\.?\s*(?:공고)?\s*\)/g;
/** '2026년', "'26년", '26년'과 '2026-2차'의 앞부분. 묶음은 따옴표 없는 두 자리 숫자다. */
const YEAR = /(?:(?<!\d)20\d{2}|['‘’]\d{2}|(?<!\d)(\d{2}))(?:\s*년도?|-(?=\d+\s*차))/g;
/** '제8차', '(2차)'. '삼신6차'처럼 글자에 붙은 것은 단지 이름이다. */
const EDITION = /(?<![가-힣a-zA-Z\d])(?:제\s*)?(\d+)\s*차/g;

type Titled = Pick<MyhomeCatalogItem, 'title' | 'announceDate'>;

/** '10년 공공임대'의 임대 기간은 남기도록, 따옴표 없는 두 자리 숫자는 공고 연도의 앞뒤 해일 때만 뺀다. */
function withoutDates({ title, announceDate }: Titled) {
  const announced = Number(announceDate?.slice(2, 4) ?? NaN);
  return title
    .replace(DATE_IN_PARENS, ' ')
    .replace(YEAR, (text, bare?: string) =>
      bare === undefined || Math.abs(Number(bare) - announced) <= 1 ? ' ' : text,
    );
}

/** 회차, 연도, 괄호 속 날짜, 공백을 뺀 제목. 회차가 없으면 null */
function seriesTitle(notice: Titled) {
  const undated = withoutDates(notice);
  const series = undated.replace(EDITION, ' ');
  return series === undated ? null : series.replace(/\s+/g, '');
}

/** '9차'. 회차가 없으면 null */
export function editionLabel(notice: Titled) {
  const [edition] = withoutDates(notice).matchAll(EDITION);
  return edition ? `${edition[1]}차` : null;
}

type DetailRow = {
  notice_slug: string;
  document_version: string;
  facts: Pick<HousingFacts, 'application'>;
};

/** 목록에 접수일이 없는 기관(SH 등)의 공고도 접수 중인지 알 수 있게, 공고문에서 정리한 기간을 채운다. */
export function withDocumentDates(
  catalog: MyhomeCatalogItem[],
  details: DetailRow[],
): MyhomeCatalogItem[] {
  const rows = new Map(details.map((row) => [row.notice_slug, row]));
  return catalog.map((notice) => {
    const facts = currentHousingDetail(notice, rows.get(notice.slug))?.facts;
    if (!facts) return notice;
    const { opensAt, closesAt } = housingApplicationDates(notice, facts);
    return { ...notice, startsOn: opensAt, endsOn: closesAt };
  });
}

/** 회차만 다른 새 공고. 접수 중이거나 예정인 것이 정확히 하나일 때만 돌려준다. */
export function nextEdition(
  current: MyhomeCatalogItem,
  catalog: MyhomeCatalogItem[],
  now: number,
): MyhomeCatalogItem | null {
  const { announceDate, supplier } = current;
  const series = seriesTitle(current);
  if (!series || !announceDate) return null;
  const editions = catalog.filter(
    (notice) =>
      notice.slug !== current.slug &&
      notice.supplier === supplier &&
      notice.announceDate !== null &&
      notice.announceDate > announceDate &&
      seriesTitle(notice) === series &&
      isOpenNotice(notice, undefined, now),
  );
  return editions.length === 1 ? editions[0] : null;
}
