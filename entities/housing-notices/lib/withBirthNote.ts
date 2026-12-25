import type { HousingDetail, HousingFacts } from '../model/housingDetail';
import { raisesIncomeForBirths } from './birthRelief.ts';

/** 본문에만 적힌 출생 자녀의 소득 가산을 `facts`에 붙인다. 본문이 없는 목록에서도 비교에 쓴다. */
export const withBirthNote = ({
  facts,
  sections,
}: Pick<HousingDetail, 'facts' | 'sections'>): HousingFacts => ({
  ...facts,
  raisesIncomeForBirths: raisesIncomeForBirths({ facts, sections }),
});
