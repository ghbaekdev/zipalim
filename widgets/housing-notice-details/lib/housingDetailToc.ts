import type { HousingDetail } from '@/entities/housing-notices/model/housingDetail';

import type { TocItem } from '@/shared/ui/PageToc';

import { HousingSectionId } from '../../../entities/housing-notices/model/housingDetail.ts';
import { RENT_CONVERSION_SECTION } from '../../../features/rent-conversions/model/rentConversion.ts';

/** 상세 화면에 나오는 순서와 같다. */
export function housingDetailToc(
  { sections, unresolved }: Pick<HousingDetail, 'sections' | 'unresolved'>,
  hasRentConversion = false,
): TocItem[] {
  const { id: conversionId, title: conversionLabel } = RENT_CONVERSION_SECTION;
  const conversion = hasRentConversion ? [{ id: conversionId, label: conversionLabel }] : [];
  const hasCosts = sections.some(({ id }) => id === HousingSectionId.COSTS);
  return [
    { id: 'notice-overview', label: '한눈에 보기' },
    { id: 'detail-summary', label: '핵심 요약' },
    { id: 'housing-match', label: '내 조건과 비교' },
    ...(hasCosts ? [] : conversion),
    ...sections.flatMap(({ id, title }, index) => [
      { id: `detail-${id}`, label: title, number: String(index + 1).padStart(2, '0') },
      ...(id === HousingSectionId.COSTS ? conversion : []),
    ]),
    ...(unresolved.length ? [{ id: 'detail-unresolved', label: '확인하지 못한 내용' }] : []),
    { id: 'housing-support', label: '함께 볼 주거비 지원' },
  ];
}
