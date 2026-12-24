import type { ComponentProps } from 'react';

import { AssessmentKey } from '@/entities/housing-notices/model/housingNotice';
import type { HousingAssessment } from '@/entities/housing-notices/model/housingNotice';

import DetailCard from '@/shared/ui/DetailCard';

import { regionText } from '../lib/matchSummary';
import MatchLockedCard from './MatchLockedCard';
import MatchResultCard from './MatchResultCard';

type Props = Omit<ComponentProps<typeof MatchResultCard>, 'assessment'> & {
  /** 저장하거나 입력한 조건이 없으면 null */
  assessment: HousingAssessment | null;
  /** 공고문을 정리한 상세가 있는지 */
  hasDetail: boolean;
};

export default function HousingAssessmentPanel({ assessment, hasDetail, ...result }: Props) {
  if (hasDetail)
    return assessment ? (
      <MatchResultCard assessment={assessment} {...result} />
    ) : (
      <MatchLockedCard conditionPath={result.conditionPath} loginHref={result.loginHref} />
    );
  if (!assessment) return null;
  const region = assessment.items.find(({ key }) => key === AssessmentKey.REGION);
  return (
    <DetailCard id="housing-match" title="내 조건과 비교">
      <p className="mt-2 leading-relaxed">
        {region && `${regionText(region)} `}
        소득과 자산은 공고문을 정리한 뒤에 비교할 수 있어요.
      </p>
    </DetailCard>
  );
}
