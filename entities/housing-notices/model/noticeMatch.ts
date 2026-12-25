export const MatchTone = { GOOD: 'good', CHECK: 'check', BLOCKED: 'blocked' } as const;
export type MatchTone = (typeof MatchTone)[keyof typeof MatchTone];

/** 내 조건과 비교한 결과 한 줄. 상세 머리, 지도, 캘린더가 같은 값을 쓴다. */
export type NoticeMatch = { tone: MatchTone; headline: string };
