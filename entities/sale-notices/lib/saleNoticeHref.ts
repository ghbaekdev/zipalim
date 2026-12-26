import type { HousingBriefRow } from '../../housing-notices/api/getHousingBriefs';
import { currentHousingDetail } from '../../housing-notices/lib/currentHousingDetail.ts';
import { indexHousingRecruitments } from '../../housing-notices/lib/indexHousingRecruitments.ts';
import type { MyhomeCatalogItem } from '../../housing-notices/model/myhomeCatalog';
import type { SaleNotice } from '../model/types';
import { SaleStatus } from '../model/types.ts';
import { saleStatus } from './saleStatus.ts';

type LinkedSale = Pick<SaleNotice, 'id' | 'catalogSlugs'>;
type ListedSale = LinkedSale & Pick<SaleNotice, 'application' | 'competition'>;

const noticeHref = (slug: string) => `/housing/${encodeURIComponent(slug)}`;

/**
 * 청약홈 공고 → 같은 공고의 공고문을 정리한 상세. 정리된 상세가 없으면 null.
 * 묶인 공고가 여럿이면 앞선(대표) 공고가 먼저다. 정정으로 원문이 바뀐 상세는 화면에 나오지 않으므로 없는 것으로 본다.
 */
function organizedSales(
  catalog: MyhomeCatalogItem[],
  briefs: HousingBriefRow[],
): (
  sale: LinkedSale,
) => { notice: MyhomeCatalogItem; href: string; brief: HousingBriefRow } | null {
  const recruitments = indexHousingRecruitments(catalog);
  const rows = new Map(briefs.map((row) => [row.notice_slug, row]));
  return ({ catalogSlugs }) => {
    for (const slug of catalogSlugs) {
      const notice = recruitments.get(slug);
      const brief = notice && currentHousingDetail(notice, rows.get(notice.slug));
      if (brief) return { notice, href: noticeHref(notice.slug), brief };
    }
    return null;
  };
}

/** 청약홈 공고 → 공고문을 정리한 공고. 정리된 상세가 없으면 null */
export function organizedSaleNotices(
  catalog: MyhomeCatalogItem[],
  briefs: HousingBriefRow[],
): (sale: LinkedSale) => MyhomeCatalogItem | null {
  const organized = organizedSales(catalog, briefs);
  return (sale) => organized(sale)?.notice ?? null;
}

/** 청약홈 공고 → 정리한 상세의 주소. 정리된 상세가 없으면 null */
export function organizedSaleHrefs(
  catalog: MyhomeCatalogItem[],
  briefs: HousingBriefRow[],
): (sale: LinkedSale) => string | null {
  const organized = organizedSales(catalog, briefs);
  return (sale) => organized(sale)?.href ?? null;
}

/**
 * 목록·지도·캘린더에서 청약홈 공고를 누르면 여는 주소. 정리된 상세가 없으면 청약홈 화면이다.
 * 마감하고 경쟁 정보가 나왔으면 그 정보가 있는 청약홈 화면을 연다. today는 상태를 정한 한국 날짜다.
 */
export function saleNoticeHrefs(
  catalog: MyhomeCatalogItem[],
  briefs: HousingBriefRow[],
  today: string,
): (sale: ListedSale) => string {
  const targetOf = saleNoticeTargets(catalog, briefs, today);
  return (sale) => targetOf(sale).href;
}

/** 청약홈 공고를 누르면 여는 화면. 정리된 상세를 열면 목록도 그 값(`brief`)으로 보여준다. */
export function saleNoticeTargets(
  catalog: MyhomeCatalogItem[],
  briefs: HousingBriefRow[],
  today: string,
): (sale: ListedSale) => { href: string; brief?: HousingBriefRow } {
  const organized = organizedSales(catalog, briefs);
  return (sale) => {
    const showsResults =
      Boolean(sale.competition) && saleStatus(sale.application, today) === SaleStatus.CLOSED;
    return (!showsResults && organized(sale)) || { href: `/housing/sales/${sale.id}` };
  };
}

/** 이 상세와 같은 공고인 청약홈 공고. 마감해 목록에서 청약홈 화면을 여는 공고도 들어간다. 상세에서 물량·경쟁 정보로 가는 길에 쓴다. */
export function salesOpeningNotice<T extends LinkedSale>(
  slug: string,
  sales: T[],
  catalog: MyhomeCatalogItem[],
  briefs: HousingBriefRow[],
): T[] {
  const organizedHref = organizedSaleHrefs(catalog, briefs);
  return sales.filter((sale) => organizedHref(sale) === noticeHref(slug));
}
