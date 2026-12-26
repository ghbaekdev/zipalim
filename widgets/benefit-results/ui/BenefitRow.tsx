import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';

import { audienceRelevance, isForAudience } from '@/entities/benefits/lib/benefitAudience';
import { formatBenefitAmount } from '@/entities/benefits/lib/formatBenefitAmount';
import {
  BenefitAudience,
  BenefitAudienceLabel,
  BenefitLevel,
  BenefitRelevance,
  BenefitCategoryLabel as CATEGORY,
  DeadlineTypeLabel as DEADLINE,
  DeadlineType,
} from '@/entities/benefits/model/types';
import type { BenefitSummary } from '@/entities/benefits/model/types';

import Badge from '@/shared/ui/Badge';

import BenefitDetails from './BenefitDetails';

type BenefitRowProps = { benefit: BenefitSummary; audience: BenefitAudience | null };

/**
 * 지원 혜택 목록의 한 줄. 펼치면 조건·기관·신청 방법을 보여준다.
 * 줄이 수백 개라 Collapsible은 쓰지 않는다. 접혀 있어도 줄마다 높이를 재서 화면이 몇 초 멈춘다.
 */
export default function BenefitRow({ benefit: b, audience }: BenefitRowProps) {
  const [open, setOpen] = useState(false);
  // 한 번 받은 내용은 접었다 펼쳐도 다시 받지 않는다.
  const [opened, setOpened] = useState(false);
  const panelId = useId();

  function toggle() {
    setOpen(!open);
    setOpened(true);
  }

  const region =
    b.level === BenefitLevel.NATIONAL ? '전국' : [b.sido, b.sigungu].filter(Boolean).join(' ');
  const audienceBadge =
    audience === null
      ? Object.values(BenefitAudience)
          .filter((target) => isForAudience(b, target))
          .map((target) => BenefitAudienceLabel[target])
          .join(' · ')
      : audienceRelevance(b, audience) === BenefitRelevance.INCLUDES &&
        `${BenefitAudienceLabel[audience]} 포함 일반`;
  const deadline =
    b.deadline_type === DeadlineType.PERIOD && (b.apply_start || b.apply_end)
      ? `${b.apply_start ?? ''} ~ ${b.apply_end ?? ''}`
      : DEADLINE[b.deadline_type ?? DeadlineType.UNKNOWN];

  return (
    <li id={`benefit-${b.service_id}`} className="target:bg-hub-canvas scroll-mt-4 sm:rounded-2xl">
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className="hub-row focus-visible:outline-ring group/trigger grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 lg:grid-cols-[minmax(0,1fr)_minmax(9rem,12rem)_auto] lg:gap-x-5"
      >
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
        <ChevronDown
          size={18}
          aria-hidden="true"
          className="text-hub-muted col-start-2 row-start-1 mt-1 shrink-0 group-aria-expanded/trigger:rotate-180 motion-safe:transition-transform lg:col-start-3"
        />
      </button>
      <div id={panelId} hidden={!open}>
        {opened && <BenefitDetails serviceId={b.service_id} audienceBadge={audienceBadge} />}
      </div>
    </li>
  );
}
