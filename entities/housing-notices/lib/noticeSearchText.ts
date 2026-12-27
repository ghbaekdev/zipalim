import type { HousingDetail } from '../model/housingDetail';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { withoutInternalTerms } from './internalTerms.ts';
import { noticeBrief } from './noticeBrief.ts';
import { noticePeriod } from './noticePeriod.ts';
import { NoticeState } from './noticeState.ts';

const SAYS_DATE = /\d월 \d+(?:[~∼-]\d+)?일/;

/** 검색 결과에 쓰는 제목. 같은 이름으로 다시 모집한 공고끼리는 공고일을 붙여 구분한다. */
export function noticeSearchTitle(
  notice: MyhomeCatalogItem,
  notices: Pick<MyhomeCatalogItem, 'slug' | 'title' | 'duplicateOf'>[],
) {
  const repeated = notices.some(
    ({ slug, title, duplicateOf }) =>
      !duplicateOf && slug !== notice.slug && title === notice.title,
  );
  return repeated && notice.announceDate
    ? `${notice.title} (${notice.announceDate.replaceAll('-', '.')} 공고)`
    : notice.title;
}

/** 검색 결과에 쓰는 설명. 정리한 공고는 그 공고의 요약을 쓴다. */
export function noticeSearchDescription({
  notice,
  detail,
  state,
  now,
}: {
  notice: MyhomeCatalogItem;
  detail: HousingDetail | undefined;
  state: NoticeState;
  now: number;
}) {
  // 취소·정정 중인 공고의 기간은 옛 값일 수 있다.
  const { text } =
    state === NoticeState.CANCELLED || state === NoticeState.CORRECTING
      ? { text: null }
      : noticePeriod(notice, detail, now);
  const period = text && text !== '확인 필요' ? `신청 기간 ${text}` : null;
  const [lead] = detail
    ? withoutInternalTerms([noticeBrief(detail)?.lead ?? '', ...detail.summary].filter(Boolean))
    : [];
  // 요약에 이미 신청 날짜가 있으면 되풀이하지 않는다.
  if (lead) return [lead, !SAYS_DATE.test(lead) && period].filter(Boolean).join(' ');
  return [notice.regions.join(', '), notice.supplier, notice.supplyType, period]
    .filter(Boolean)
    .join(' · ');
}
