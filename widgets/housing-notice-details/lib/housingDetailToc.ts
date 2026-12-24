import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import type { TocItem } from '@/shared/ui/PageToc';

import type { DetailExtra, DetailExtras } from './detailExtras';
import { placeExtras } from './detailExtras.ts';

const toItem = ({ id, title }: DetailExtra): TocItem => ({ id, label: title });

/** 상세 화면에 나오는 순서와 같다. */
export function housingDetailToc(
  { sections, unresolved }: Pick<HousingDetail, 'sections' | 'unresolved'>,
  { match = true, ...extras }: Partial<DetailExtras> & { match?: boolean } = {},
): TocItem[] {
  const { lead, after } = placeExtras(sections, extras);
  return [
    { id: 'notice-overview', label: '한눈에 보기' },
    { id: 'detail-summary', label: '핵심 요약' },
    ...(match ? [{ id: 'housing-match', label: '내 조건과 비교' }] : []),
    ...lead.map(toItem),
    ...sections.flatMap(({ id, title }, index) => {
      const extra = after[id];
      return [
        { id: `detail-${id}`, label: title, number: String(index + 1).padStart(2, '0') },
        ...(extra ? [toItem(extra)] : []),
      ];
    }),
    ...(unresolved.length ? [{ id: 'detail-unresolved', label: '확인하지 못한 내용' }] : []),
    { id: 'housing-support', label: '함께 볼 주거비 지원' },
  ];
}
