import type { StepItem } from '@/entities/housing-notices/lib/scheduleSteps';

import { stepParts } from '../lib/scheduleParts';
import type { NumberedStep } from '../lib/scheduleParts';
import FoldedSection from './FoldedSection';

type Props = {
  items: StepItem[];
  /** 지난 일정을 접을 때 견줄 한국 날짜 YYYY-MM-DD. 접지 않으면 비운다. */
  today?: string;
};

/** 번호가 붙은 단계. 확실히 지난 일정은 접어서 위에 둔다. */
export default function StepList({ items, today }: Props) {
  const { past, rest } = stepParts(items, today);
  return (
    <>
      {past.length > 0 && (
        <FoldedSection title={`지난 일정 ${past.length}개`}>
          <Steps steps={past} />
        </FoldedSection>
      )}
      {rest.length > 0 && <Steps steps={rest} />}
    </>
  );
}

function Steps({ steps }: { steps: NumberedStep[] }) {
  return (
    <ol>
      {steps.map(({ number, label, when, how }) => (
        <li
          key={number}
          value={number}
          className="group/step grid grid-cols-[1.75rem_minmax(0,1fr)] gap-x-3"
        >
          <span aria-hidden="true" className="flex flex-col items-center gap-1">
            <span className="bg-hub-filter-blue-surface text-hub-blue-ink grid size-7 shrink-0 place-items-center rounded-full text-sm font-bold tabular-nums">
              {number}
            </span>
            <span className="bg-hub-line w-0.5 flex-1 group-last/step:hidden" />
          </span>
          <div className="pb-5 group-last/step:pb-0">
            <p className="font-semibold">{label}</p>
            <p className="tabular-nums">{when}</p>
            {how && <p className="text-hub-muted text-sm leading-relaxed">{how}</p>}
          </div>
        </li>
      ))}
    </ol>
  );
}
