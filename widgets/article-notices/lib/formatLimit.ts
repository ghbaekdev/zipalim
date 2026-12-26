import type { AmountRange } from './newlywedIncomeLimits.ts';

/** 한도를 만원으로 적는다. 올리면 신청할 수 없는 소득이 한도 안처럼 보여 아래는 버린다. */
export function formatLimit({ min, max }: AmountRange) {
  const [low, high] = [min, max].map((won) => Math.floor(won / 10_000).toLocaleString('ko-KR'));
  return low === high ? `${low}만원` : `${low}만~${high}만원`;
}

function costText(won: number) {
  // 월세처럼 작은 금액은 천원까지 보인다.
  if (won < 10_000_000) return `${(Math.round(won / 1_000) / 10).toLocaleString('ko-KR')}만`;
  const manwon = Math.round(won / 10_000);
  const eok = Math.floor(manwon / 10_000);
  const rest = manwon % 10_000;
  return [eok && `${eok}억`, rest && `${rest.toLocaleString('ko-KR')}만`].filter(Boolean).join(' ');
}

/** 보증금과 월세. 한도가 아니라 내는 돈이라 반올림한다. */
export function formatCost({ min, max }: AmountRange) {
  const [low, high] = [costText(min), costText(max)];
  return low === high ? `${low}원` : `${low}~${high}원`;
}
