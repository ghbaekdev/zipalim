import { indexHousingRecruitments } from '../../housing-notices/lib/indexHousingRecruitments.ts';
import type { MyhomeCatalogItem } from '../../housing-notices/model/myhomeCatalog';
import type { SaleNotice } from '../model/types';
import { privateSaleSlug } from './privateSaleSlug.ts';
import { announcementKey } from './saleCorrections.ts';

/**
 * 청약홈 공고와 묶인 카탈로그 공고의 slug → 청약홈 공고 id.
 * 묶인 카탈로그 공고는 분양 목록과 지도에서 청약홈 공고로만 보인다.
 */
export function applyhomeLinks(sales: SaleNotice[], catalog: MyhomeCatalogItem[]) {
  const recruitments = indexHousingRecruitments(catalog);
  // 묶은 뒤에 정정공고가 대표가 됐거나 따로 올라왔을 수 있어
  // 지금의 대표 공고와, 정정 표시를 뗀 제목이 같은 공고도 함께 묶는다.
  const linkedSlugs = new Map<string, string>();
  for (const { id, catalogSlugs } of sales)
    // 민영은 수집 목록에 막 들어와 아직 묶이지 않았어도 번호로 알 수 있다.
    for (const slug of [...catalogSlugs, privateSaleSlug(id)])
      for (const linked of [slug, recruitments.get(slug)?.slug ?? slug])
        if (!linkedSlugs.has(linked)) linkedSlugs.set(linked, id);
  const byKey = new Map<string, string>();
  for (const notice of catalog) {
    const id = linkedSlugs.get(notice.slug);
    const key = announcementKey(notice);
    if (id !== undefined && !byKey.has(key)) byKey.set(key, id);
  }
  return new Map(
    catalog.flatMap((notice): [string, string][] => {
      const id = byKey.get(announcementKey(notice));
      return id === undefined ? [] : [[notice.slug, id]];
    }),
  );
}
