import { audienceRelevance, isForAudience } from '@/entities/benefits/lib/benefitAudience';
import {
  BenefitAudience,
  BenefitAudienceLabel,
  BenefitRelevance,
} from '@/entities/benefits/model/types';
import type { BenefitSummary } from '@/entities/benefits/model/types';

/** 혜택 이름 아래에 붙는 대상 표시. 붙일 말이 없으면 false나 빈 문자열이다. */
export function benefitAudienceBadge(benefit: BenefitSummary, audience: BenefitAudience | null) {
  return audience === null
    ? Object.values(BenefitAudience)
        .filter((target) => isForAudience(benefit, target))
        .map((target) => BenefitAudienceLabel[target])
        .join(' · ')
    : audienceRelevance(benefit, audience) === BenefitRelevance.INCLUDES &&
        `${BenefitAudienceLabel[audience]} 포함 일반`;
}
