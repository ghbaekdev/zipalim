import type { HousingConditions } from '../model/types';
import { HomeOwnership } from '../model/types.ts';

/** "본인이나 가족 이름으로 된 집이 있나요?"의 답. 배우자 집은 내 집으로 본다. */
export const HomeAnswer = {
  NONE: 'none',
  FAMILY: 'family',
  MINE: 'mine',
  UNKNOWN: 'unknown',
} as const;
export type HomeAnswer = (typeof HomeAnswer)[keyof typeof HomeAnswer];

type HomeOwnerships = Pick<HousingConditions, 'applicantHomeOwnership' | 'householdHomeOwnership'>;

const { OWNED, NOT_OWNED, UNKNOWN } = HomeOwnership;
const ownerships: Record<HomeAnswer, HomeOwnerships> = {
  [HomeAnswer.NONE]: { applicantHomeOwnership: NOT_OWNED, householdHomeOwnership: NOT_OWNED },
  [HomeAnswer.FAMILY]: { applicantHomeOwnership: NOT_OWNED, householdHomeOwnership: OWNED },
  [HomeAnswer.MINE]: { applicantHomeOwnership: OWNED, householdHomeOwnership: OWNED },
  [HomeAnswer.UNKNOWN]: { applicantHomeOwnership: UNKNOWN, householdHomeOwnership: UNKNOWN },
};

/** 저장할 두 값. 둘은 늘 함께 저장한다. */
export const toHomeOwnership = (answer: HomeAnswer) => ownerships[answer];

/** 저장한 값이 뜻하는 답. 예전에 세대에 집이 있다고만 답했으면 누구 집인지 몰라 null */
export function homeAnswerOf(conditions: HomeOwnerships | null | undefined): HomeAnswer | null {
  const household = conditions?.householdHomeOwnership;
  if (household === NOT_OWNED) return HomeAnswer.NONE;
  if (household === UNKNOWN) return HomeAnswer.UNKNOWN;
  if (household !== OWNED) return null;
  const own = conditions?.applicantHomeOwnership;
  if (own === OWNED) return HomeAnswer.MINE;
  return own === NOT_OWNED ? HomeAnswer.FAMILY : null;
}

/** 조건 입력 화면과 공고 상세가 함께 쓰는 질문 */
export const homeQuestion = {
  title: '본인이나 가족 이름으로 된 집이 있나요?',
  hint: '배우자 집은 내 집으로, 가족은 주민등록등본에 함께 있는 사람만 봐요.',
  options: [
    { value: HomeAnswer.NONE, label: '모두 없어요' },
    { value: HomeAnswer.FAMILY, label: '가족 집만 있어요' },
    { value: HomeAnswer.MINE, label: '내 집이 있어요' },
    { value: HomeAnswer.UNKNOWN, label: '잘 모르겠어요' },
  ],
} as const;
