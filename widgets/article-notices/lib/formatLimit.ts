import type { LimitRange } from './newlywedIncomeLimits.ts';

/** 한도를 만원으로 적는다. 올리면 신청할 수 없는 소득이 한도 안처럼 보여 아래는 버린다. */
export function formatLimit({ min, max }: LimitRange) {
  const [low, high] = [min, max].map((won) => Math.floor(won / 10_000).toLocaleString('ko-KR'));
  return low === high ? `${low}만원` : `${low}만~${high}만원`;
}
