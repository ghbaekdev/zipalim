import type { ComponentProps, ReactNode } from 'react';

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
  /** 원문을 구할 수 없거나 정리할 때가 지나, 정리한 내용이 생기지 않는 공고 */
  checkOfficial: boolean;
  /** 조건이 없을 때 넓은 화면에서 바로 묻는 질문. 물을 것이 없으면 비운다. */
  quickMatch?: ReactNode;
};

export default function HousingAssessmentPanel({
  assessment,
  hasDetail,
  checkOfficial,
  quickMatch,
  ...result
}: Props) {
  if (hasDetail)
    return assessment ? (
      <MatchResultCard assessment={assessment} {...result} />
    ) : (
      <>
        {quickMatch}
        {/* 좁은 화면은 질문이 머리에 있고, 넓은 화면은 이 자리에 있다. */}
        <div className={quickMatch ? 'lg:hidden' : undefined}>
          <MatchLockedCard conditionPath={result.conditionPath} loginHref={result.loginHref} />
        </div>
      </>
    );
  if (!assessment) return null;
  const region = assessment.items.find(({ key }) => key === AssessmentKey.REGION);
  return (
    <DetailCard id="housing-match" title="내 조건과 비교">
      <p className="mt-2 leading-relaxed">
        {region && `${regionText(region)} `}
        {checkOfficial
          ? '소득과 자산 기준은 공식 공고문에서 확인해 주세요.'
          : '소득과 자산은 공고문을 정리한 뒤에 비교할 수 있어요.'}
      </p>
    </DetailCard>
  );
}
