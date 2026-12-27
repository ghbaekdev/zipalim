import { koreanToday } from '../../../shared/lib/koreanToday.ts';
import type { MyhomeCatalogItem } from '../model/myhomeCatalog';

const ISO_DATE = /^\d{4}-\d{2}-\d{2}$/;

/**
 * 공고 상세의 내용이 마지막으로 바뀐 한국 날짜. 공고일과 공고문을 정리한 날 중 늦은 날이다.
 * organizedAt은 지금 원문으로 정리한 시각이고, 정리하지 않았으면 undefined다. 둘 다 모르면 null
 */
export function noticeModifiedOn(
  { announceDate }: Pick<MyhomeCatalogItem, 'announceDate'>,
  organizedAt: string | undefined,
): string | null {
  const announced = announceDate && ISO_DATE.test(announceDate) ? announceDate : null;
  const time = Date.parse(organizedAt ?? '');
  const organized = Number.isNaN(time) ? null : koreanToday(time);
  if (!announced || !organized) return announced ?? organized;
  return organized > announced ? organized : announced;
}
