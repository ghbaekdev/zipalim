import type { QuestionGroup } from './questionGroups';
import { QuestionId } from './questionGroups.ts';

const MIN_GROUPS = 4;

/** 광고를 뒤에 둘 묶음. 앞의 것이 없으면 다음 것을 쓴다. */
const PLACES = [QuestionId.STAY, QuestionId.PREPARE];

/** 본문 중간 광고를 뒤에 붙일 묶음의 순서. 본문이 짧거나 마땅한 곳이 없으면 -1 */
export function middleAdIndex(groups: QuestionGroup[]) {
  if (groups.length < MIN_GROUPS) return -1;
  const place = PLACES.find((question) => groups.some(({ id }) => id === question));
  return groups.findIndex(({ id }) => id === place);
}
