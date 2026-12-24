import type { MissingCondition } from '@/entities/housing-notices/model/housingNotice';

import { conditionQuestions } from './conditionDraft.ts';

/** 빈 조건을 묻는 질문 번호. 묻는 질문이 없으면 undefined */
export function conditionStepOf(missing: MissingCondition) {
  const step = conditionQuestions.findIndex(({ fields, housing }) =>
    [...fields, ...housing].some((key) => key === missing),
  );
  return step < 0 ? undefined : step;
}
