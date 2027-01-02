import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { HousingBriefRow } from '../../housing-notices/api/getHousingBriefs';
import { currentHousingDetail } from '../../housing-notices/lib/currentHousingDetail.ts';
import {
  housingApplicationStatus,
  isClosedCorrection,
} from '../../housing-notices/lib/housingApplicationPeriod.ts';
import { indexHousingRecruitments } from '../../housing-notices/lib/indexHousingRecruitments.ts';
import type { HousingFacts } from '../../housing-notices/model/housingDetail';
import type { MyhomeCatalog } from '../../housing-notices/model/myhomeCatalog';
import { MyhomePdfStatus } from '../../housing-notices/model/myhomeCatalog.ts';
import { saleNoticeHrefs } from '../../sale-notices/lib/saleNoticeHref.ts';
import { parseSaleSaveKey, saleSaveKey } from '../../sale-notices/lib/saleSaveKey.ts';
import { saleSaveLinks } from '../../sale-notices/lib/saleSaveLinks.ts';
import { saleStatus } from '../../sale-notices/lib/saleStatus.ts';
import type { SaleSnapshot } from '../../sale-notices/model/types';
import type { SavedNoticeRow } from '../model/savedNoticeRow';
import { SavedNoticeCorrection, SavedNoticeStatus } from '../model/savedNoticeRow.ts';
import type { SavedHousingNotice } from '../model/types';
import { savedNoticeChanged } from './savedNoticeChanged.ts';

/** 청약홈 분양인데 지금 공고를 못 읽어 유형을 모를 때의 이름 */
const SALE_LABEL = '분양';

type DetailRow = { notice_slug: string; document_version: string; facts: HousingFacts };

/**
 * 저장한 공고를 지금 카탈로그와 맞춰 한 줄씩 만든다.
 * 같은 모집으로 합쳐진 공고(정정·중복)는 한 줄로 묶고, 공식 링크와 원문 변경은 묶은 기록 모두에서 찾는다.
 * 청약홈 분양 공고(또는 그에 묶인 카탈로그 공고)는 `sales`로 지금 공고를 찾아 청약홈 줄로 만든다.
 * 청약홈 줄은 목록처럼 `briefs`에 정리된 상세가 있으면 그 상세를 연다.
 * `sales`를 못 읽었으면(null·undefined) 청약홈 줄은 확인 필요로, 카탈로그 공고는 카탈로그 줄로 남는다.
 */
export function toSavedNoticeRows(
  savedNotices: SavedHousingNotice[],
  catalog: Pick<MyhomeCatalog, 'notices' | 'verificationUnavailable'> | null | undefined,
  details: DetailRow[],
  now: number,
  sales?: SaleSnapshot | null,
  briefs: HousingBriefRow[] = [],
): SavedNoticeRow[] {
  const recruitments = indexHousingRecruitments(catalog?.notices ?? []);
  const links = saleSaveLinks(sales?.notices ?? [], catalog?.notices ?? []);
  const today = koreanToday(now);
  const hrefOf = saleNoticeHrefs(catalog?.notices ?? [], briefs, today);
  const groups = new Map<string, SavedHousingNotice[]>();
  for (const notice of savedNotices) {
    const current = recruitments.get(notice.notice_slug);
    const linkedId = links.get(notice.notice_slug);
    const key =
      linkedId === undefined
        ? (current?.recruitmentId ?? current?.slug ?? notice.notice_slug)
        : saleSaveKey(linkedId);
    const group = groups.get(key) ?? [];
    group.push(notice);
    groups.set(key, group);
  }
  const rows = new Map(details.map((row) => [row.notice_slug, row]));
  return [...groups.entries()].map(([key, [notice, ...aliases]]) => {
    const applyhomeId = parseSaleSaveKey(key);
    const applyhome = applyhomeId && sales?.notices.find(({ id }) => id === applyhomeId);
    if (applyhome) {
      return {
        ...notice,
        official_url:
          applyhome.url || [notice, ...aliases].find((item) => item.official_url)?.official_url,
        // 해제하면 묶인 키가 모두 풀리도록 청약홈 키를 대표로 쓴다.
        notice_slug: key,
        title: applyhome.title,
        location: applyhome.location,
        status: saleStatus(applyhome.application, today),
        kindLabel: applyhome.kind,
        changed: false,
        detailHref: hrefOf(applyhome),
      };
    }
    const current = recruitments.get(notice.notice_slug);
    const verified = catalog?.verificationUnavailable ? undefined : current;
    const correcting =
      current?.pdfStatus === MyhomePdfStatus.CORRECTION_PENDING &&
      !isClosedCorrection(current, now);
    const facts = verified && currentHousingDetail(verified, rows.get(verified.slug))?.facts;
    return {
      ...notice,
      official_url:
        current?.resolvedOfficialUrl ??
        current?.officialUrl ??
        [notice, ...aliases].find((item) => item.official_url)?.official_url,
      notice_slug: current?.slug ?? notice.notice_slug,
      title: current?.title ?? notice.title,
      location: current?.regions.join(', ') || notice.location,
      status:
        current?.pdfStatus === MyhomePdfStatus.CANCELLED
          ? SavedNoticeStatus.CANCELLED
          : verified && !correcting
            ? housingApplicationStatus(verified, facts, now)
            : SavedNoticeStatus.NEEDS_CHECK,
      correction: correcting
        ? SavedNoticeCorrection.PENDING
        : verified?.documentRevision
          ? SavedNoticeCorrection.CORRECTED
          : undefined,
      changed: [notice, ...aliases].some(({ official_snapshot }) =>
        savedNoticeChanged(official_snapshot, verified),
      ),
      kindLabel: applyhomeId ? SALE_LABEL : `공공${notice.kind}`,
      detailHref: current ? `/housing/${current.slug}` : undefined,
    };
  });
}
