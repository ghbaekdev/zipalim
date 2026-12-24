import type { StepItem } from '@/entities/housing-notices/lib/scheduleSteps';
import { HousingBlockType } from '@/entities/housing-notices/model/housingDetail';

import DetailCard from '@/shared/ui/DetailCard';

import DetailBlock from './DetailBlock';

const TITLE = '이 공고에 신청하셨나요?';

/** 신청이 끝난 공고에서 이미 신청한 사람이 볼 남은 일정 */
export default function RemainingStepsCard({ steps }: { steps: StepItem[] }) {
  return (
    <DetailCard id="remaining-steps" title={TITLE}>
      <p className="text-hub-muted mt-1 mb-4 leading-relaxed">다음 일정을 확인하세요.</p>
      <DetailBlock block={{ type: HousingBlockType.STEPS, items: steps }} label={TITLE} />
    </DetailCard>
  );
}
