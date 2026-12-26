import { HousingTarget } from '../../../entities/housing-notices/model/housingDetail.ts';

/** 신혼부부와 기준을 함께 쓰는 대상 */
const coupleTargets: HousingTarget[] = [
  HousingTarget.NEWLYWED,
  HousingTarget.ENGAGED,
  HousingTarget.NEWBORN,
  HousingTarget.SINGLE_PARENT,
  HousingTarget.LOW_INCOME,
  HousingTarget.OTHER,
];

/** 이 대상만 받는 공고라면 이름에 신혼부부가 없는 구간이나 주택도 신혼부부의 것이다. */
export const isOnlyForCouples = (targetGroups: HousingTarget[]) =>
  targetGroups.every((target) => coupleTargets.includes(target));
