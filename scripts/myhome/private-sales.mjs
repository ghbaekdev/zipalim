// 청약홈에만 있는 민영 분양을 카탈로그 공고로 만든다. 공고문을 확인하고 Muse가 정리할 수 있게 한다.
import { privateSaleSlug } from '../../entities/sale-notices/lib/privateSaleSlug.ts';
import { SaleKind } from '../../entities/sale-notices/model/types.ts';

/**
 * 접수가 끝나지 않은 민영 분양. `selected`에 청약홈 공고 번호를 쉼표로 적으면 그 공고만 만든다.
 * today는 한국 날짜(YYYY-MM-DD)다.
 */
export function privateSaleNotices(sales, today, selected = '') {
  const ids = selected
    .split(',')
    .map((id) => id.trim())
    .filter(Boolean);
  return sales
    .filter(
      ({ id, kind, application, url }) =>
        kind === SaleKind.PRIVATE &&
        application.endsOn >= today &&
        Boolean(url) &&
        (!ids.length || ids.includes(id)),
    )
    .map((sale) => ({
      slug: privateSaleSlug(sale.id),
      officialSource: 'applyhome',
      kind: '분양',
      title: sale.title,
      supplier: sale.developer,
      supplyType: SaleKind.PRIVATE,
      noticeStatus: '',
      regions: [sale.region.replace('|', ' ')],
      announceDate: sale.announceDate,
      startsOn: sale.application.startsOn,
      endsOn: sale.application.endsOn,
      officialUrl: sale.url,
    }));
}
