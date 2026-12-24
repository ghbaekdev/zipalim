import type { HousingAssessment } from '@/entities/housing-notices/model/housingNotice';

import {
  AssessmentKey,
  AssessmentStatus,
} from '../../../entities/housing-notices/model/housingNotice.ts';

/** 목록의 공고 한 줄에 쓰는, 전체 결과를 정한 이유 최대 두 개 */
export function assessmentReasons({ status, items }: HousingAssessment) {
  if (status === AssessmentStatus.ELIGIBLE) return [];
  const deciding = items.filter(
    // 거주지는 전체 결과에 넣지 않으므로 이유로도 보여주지 않는다.
    (item) => item.key !== AssessmentKey.RESIDENCE && item.status === status,
  );
  const isCar = ({ key }: (typeof deciding)[number]) => key === AssessmentKey.CAR;
  // 총자산과 자동차가 두 자리를 모두 차지하지 않게 자동차를 맨 뒤에 둔다.
  return [...deciding.filter((item) => !isCar(item)), ...deciding.filter(isCar)]
    .slice(0, 2)
    .map(({ label, reason }) => `${label}: ${reason}`);
}
