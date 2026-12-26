import type { MyhomeCatalogItem } from '../model/myhomeCatalog';
import { MyhomeKind } from '../model/types.ts';

/** 유형을 나란히 견줄 때 쓰는 묶음. 화면의 공고에는 공고에 적힌 원래 이름을 쓴다. */
export const HousingKindGroup = {
  HAPPY: '행복주택',
  PURCHASED: '매입임대·특화 임대',
  PUBLIC_RENTAL: '국민·영구·공공임대',
  LONG_TERM: '장기전세·장기안심',
  YOUTH_SAFE: '청년안심주택',
  PUBLIC_SALE: '공공분양',
  PRIVATE_SALE: '민영분양',
  OTHER: '기타',
} as const;
export type HousingKindGroup = (typeof HousingKindGroup)[keyof typeof HousingKindGroup];

const PRIVATE_SALE_TYPE = '민영';

/** 앞에서부터 맞춘다. '국민공공임대주택'이 매입임대로 가지 않게 공공임대를 먼저 본다. */
const rentalGroups: [RegExp, HousingKindGroup][] = [
  [/^행복주택/, HousingKindGroup.HAPPY],
  [/^청년안심주택/, HousingKindGroup.YOUTH_SAFE],
  [/^장기(?:전세|안심)/, HousingKindGroup.LONG_TERM],
  [/국민임대|영구임대|공공임대/, HousingKindGroup.PUBLIC_RENTAL],
  [
    /매입임대|수요자맞춤형|도시형생활주택|희망하우징|사회주택|집주인임대|두레주택/,
    HousingKindGroup.PURCHASED,
  ],
];

export function housingKindGroup({
  kind,
  supplyType,
  title,
}: Pick<MyhomeCatalogItem, 'kind' | 'supplyType' | 'title'>): HousingKindGroup {
  if (kind === MyhomeKind.SALE)
    return supplyType === PRIVATE_SALE_TYPE
      ? HousingKindGroup.PRIVATE_SALE
      : HousingKindGroup.PUBLIC_SALE;
  // 장기전세주택2도 미리내집이라 부르므로 '일반주택형'까지 봐야 한다.
  if (title.includes('일반주택형 미리내집')) return HousingKindGroup.PURCHASED;
  return rentalGroups.find(([name]) => name.test(supplyType))?.[1] ?? HousingKindGroup.OTHER;
}
