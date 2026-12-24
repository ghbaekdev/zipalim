import { HOME_FINDER_SECTION } from '../../../features/home-finder/model/homeFinder.ts';
import type { QuestionGroup } from './questionGroups';

/** 본문 위의 탭. 화면에 나오는 순서와 같다. */
export function housingDetailToc(
  groups: QuestionGroup[],
  { homeFinder }: { homeFinder: boolean },
): { id: string; label: string }[] {
  return [
    { id: 'detail-summary', label: '요약' },
    ...(homeFinder ? [{ id: HOME_FINDER_SECTION.id, label: '집 찾기' }] : []),
    ...groups.map(({ id, tab }) => ({ id, label: tab })),
  ];
}
