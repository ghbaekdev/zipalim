import type { Benefit, BenefitSummary } from '../model/types';

/** 목록을 여는 브라우저에 보낼 값만 남긴다. */
export function toBenefitSummary(benefit: Benefit): BenefitSummary {
  return {
    service_id: benefit.service_id,
    name: benefit.name,
    level: benefit.level,
    sido: benefit.sido,
    sigungu: benefit.sigungu,
    relevance: benefit.relevance,
    youth_relevance: benefit.youth_relevance,
    category: benefit.category,
    amount_max_krw: benefit.amount_max_krw,
    marriage_max_years: benefit.marriage_max_years,
    prospective_allowed: benefit.prospective_allowed,
    age_min: benefit.age_min,
    age_max: benefit.age_max,
    homeless_required: benefit.homeless_required,
    deadline_type: benefit.deadline_type,
    apply_start: benefit.apply_start,
    apply_end: benefit.apply_end,
    stale_suspect: benefit.stale_suspect,
  };
}
