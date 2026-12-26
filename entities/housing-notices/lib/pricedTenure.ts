import type { HousingFacts } from '../model/housingDetail';
import { HousingTenure } from '../model/housingDetail.ts';

type Priced = Pick<HousingFacts, 'tenure'> & { costs?: Partial<HousingFacts['costs']> };

/**
 * 금액을 적고 고를 때 쓰는 임대 유형. 매입임대 '전세형'은 분류가 전세지만 월세도 받는 집이 있어 월세처럼 다룬다.
 * 목록과 지도의 전세·월세 필터는 공고의 분류를 그대로 쓴다.
 */
export function pricedTenure({ tenure, costs }: Priced): HousingTenure {
  const paysRent = (costs?.monthlyRentMinKrw ?? 0) > 0;
  return tenure === HousingTenure.JEONSE && paysRent ? HousingTenure.MONTHLY : tenure;
}
