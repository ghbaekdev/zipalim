import type { HomeAnswer } from '@/entities/household-profiles/lib/homeAnswer';
import type { AssessmentItem } from '@/entities/housing-notices/model/housingNotice';
import type { MatchTone } from '@/entities/housing-notices/model/noticeMatch';

import { homeQuestion } from '../../../entities/household-profiles/lib/homeAnswer.ts';
import { MarriageStatus } from '../../../entities/household-profiles/model/types.ts';

/** 공고 상세에서 바로 묻는 질문. 값은 이벤트 기록에 쓰는 이름이다. */
export const QuickQuestion = { HOME: 'home', MARRIAGE: 'marriage', AGE: 'age' } as const;
export type QuickQuestion = (typeof QuickQuestion)[keyof typeof QuickQuestion];

export type QuickAnswers = {
  [QuickQuestion.HOME]?: HomeAnswer;
  [QuickQuestion.MARRIAGE]?: MarriageStatus;
  /** 태어난 해 */
  [QuickQuestion.AGE]?: number;
};

export type QuickStep = {
  question: QuickQuestion;
  /** 이 질문을 포함해 남은 질문 수 */
  remaining: number;
};

export type QuickResult = {
  tone: MatchTone;
  title: string;
  description: string;
  /** 답한 조건을 공고 기준과 비교한 줄 */
  items: AssessmentItem[];
  /** 이어서 입력하면 더 확인할 수 있는 조건이 있는지 */
  hasMore: boolean;
};

export type QuickMatchRequest = {
  slug: string;
  answers: QuickAnswers;
  /** 저장된 답을 빼고 처음부터 다시 답하는지 */
  restarted: boolean;
};

export const quickChoices = {
  [QuickQuestion.HOME]: homeQuestion,
  [QuickQuestion.MARRIAGE]: {
    title: '지금 어떤 상황인가요?',
    hint: null,
    options: [
      { value: MarriageStatus.OTHER, label: '미혼' },
      { value: MarriageStatus.PROSPECTIVE, label: '결혼 예정' },
      { value: MarriageStatus.MARRIED, label: '결혼했어요' },
    ],
  },
} as const;
