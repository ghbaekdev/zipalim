import {
  type ConversionTerms,
  DEFAULT_STEP_KRW,
} from '../../../entities/housing-notices/lib/convertRent.ts';
import { formatKrw } from '../../../entities/housing-notices/lib/formatHousingFacts.ts';

/** 계산에 쓴 조건 한 줄. 공고문에 없는 단위를 공고문 기준이라고 적지 않는다. */
export function describeTerms({ increase, decrease, stepKrw }: ConversionTerms) {
  const stated = [
    increase && `증액 연 ${increase.ratePercent}%`,
    decrease && `감액 연 ${decrease.ratePercent}%`,
    increase?.minAddedKrw && `${formatKrw(increase.minAddedKrw)}부터`,
    stepKrw && `${formatKrw(stepKrw)} 단위`,
  ].filter(Boolean);
  const basis = `${stated.join(', ')} (공고문 기준)`;
  if (stepKrw) return basis;
  return `${basis} · 공고문에 전환 단위가 없어 ${formatKrw(DEFAULT_STEP_KRW)}씩 계산해요`;
}
