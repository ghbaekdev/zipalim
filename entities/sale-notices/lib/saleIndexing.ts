import type { HousingBriefRow } from '../../housing-notices/api/getHousingBriefs';
import type { MyhomeCatalogItem } from '../../housing-notices/model/myhomeCatalog';
import type { SaleNotice } from '../model/types';
import { SaleStatus } from '../model/types.ts';
import { organizedSaleNotices } from './saleNoticeHref.ts';
import { saleStatus } from './saleStatus.ts';

type Sale = Pick<SaleNotice, 'id' | 'catalogSlugs' | 'application'>;

export type SaleIndexing = {
  /** 같은 공고의 공고문을 정리한 상세. 있으면 그 주소가 대표 주소다. */
  organized: MyhomeCatalogItem | null;
  /** 마감했고 정리한 상세도 없어 표만 남은 공고. 검색에 내지 않는다. */
  thin: boolean;
};

/**
 * 청약홈 화면을 검색에 어떻게 낼지. today는 한국 날짜다.
 * 카탈로그나 정리한 상세를 읽지 못했으면(null) 검색에서 잘못 빠지지 않게 그대로 둔다.
 */
export function saleIndexing(
  catalog: MyhomeCatalogItem[] | null,
  briefs: HousingBriefRow[] | null,
  today: string,
): (sale: Sale) => SaleIndexing {
  if (!catalog || !briefs) return () => ({ organized: null, thin: false });
  const organizedOf = organizedSaleNotices(catalog, briefs);
  return (sale) => {
    const organized = organizedOf(sale);
    return {
      organized,
      thin: !organized && saleStatus(sale.application, today) === SaleStatus.CLOSED,
    };
  };
}
