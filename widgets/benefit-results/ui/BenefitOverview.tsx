import { formatBenefitAmount } from '@/entities/benefits/lib/formatBenefitAmount';
import {
  BenefitLevel,
  BenefitCategoryLabel as CATEGORY,
  DeadlineTypeLabel as DEADLINE,
  DeadlineType,
} from '@/entities/benefits/model/types';
import type { BenefitSummary } from '@/entities/benefits/model/types';

import Badge from '@/shared/ui/Badge';

type Props = { benefit: BenefitSummary; audienceBadge: string | false };

/** 지원 혜택 한 줄의 이름·지역과 금액·신청 기간. 두 칸이 부모 격자에 바로 놓인다. */
export default function BenefitOverview({ benefit: b, audienceBadge }: Props) {
  const region =
    b.level === BenefitLevel.NATIONAL ? '전국' : [b.sido, b.sigungu].filter(Boolean).join(' ');
  const deadline =
    b.deadline_type === DeadlineType.PERIOD && (b.apply_start || b.apply_end)
      ? `${b.apply_start ?? ''} ~ ${b.apply_end ?? ''}`
      : DEADLINE[b.deadline_type ?? DeadlineType.UNKNOWN];

  return (
    <>
      <span className="grid min-w-0 gap-1.5">
        <strong className="hub-result-title">{b.name}</strong>
        <span className="text-hub-subtle text-sm">
          {region || '지역 확인 필요'} · {CATEGORY[b.category] ?? b.category}
        </span>
        {audienceBadge && (
          <span className="flex">
            <Badge tone="blue">{audienceBadge}</Badge>
          </span>
        )}
      </span>
      <span className="text-hub-muted col-start-1 row-start-2 flex flex-wrap gap-x-3 gap-y-1 text-sm tabular-nums lg:col-start-2 lg:row-start-1 lg:grid">
        {b.amount_max_krw ? (
          <strong className="text-hub-ink">최대 {formatBenefitAmount(b.amount_max_krw)}</strong>
        ) : null}
        <span>신청 {deadline}</span>
      </span>
    </>
  );
}
