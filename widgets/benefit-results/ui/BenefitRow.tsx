import { ChevronDown } from 'lucide-react';
import { useId, useState } from 'react';

import type { BenefitAudience, BenefitSummary } from '@/entities/benefits/model/types';

import { benefitAudienceBadge } from '../lib/benefitAudienceBadge';
import BenefitDetails from './BenefitDetails';
import BenefitOverview from './BenefitOverview';

type BenefitRowProps = { benefit: BenefitSummary; audience: BenefitAudience | null };

/**
 * 지원 혜택 목록의 한 줄. 펼치면 조건·기관·신청 방법을 보여준다.
 * 줄이 수백 개라 화면 밖의 줄은 그리지 않고(content-visibility), Collapsible은 쓰지 않는다. 접혀 있어도 줄마다 높이를 재서 화면이 몇 초 멈춘다.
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

  const audienceBadge = benefitAudienceBadge(b, audience);

  return (
    <li
      id={`benefit-${b.service_id}`}
      className="target:bg-hub-canvas scroll-mt-4 [contain-intrinsic-size:auto_8.75rem] [content-visibility:auto] sm:rounded-2xl lg:[contain-intrinsic-size:auto_7rem]"
    >
      <button
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={toggle}
        className="hub-row focus-visible:outline-ring group/trigger grid w-full cursor-pointer grid-cols-[minmax(0,1fr)_auto] items-start gap-x-3 gap-y-2 py-4 text-left focus-visible:outline-2 focus-visible:-outline-offset-2 lg:grid-cols-[minmax(0,1fr)_minmax(9rem,12rem)_auto] lg:gap-x-5"
      >
        <BenefitOverview benefit={b} audienceBadge={audienceBadge} />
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
