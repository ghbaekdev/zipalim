import { ChevronDown } from 'lucide-react';

import Collapsible, { CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/Collapsible';

import { MOVE_IN_LABELS, MoveIn } from '../model/homeFinder';
import type { PriceBasis } from '../model/homeFinder';
import type { HomeFinder } from '../model/useHomeFinder';
import BudgetFilter from './BudgetFilter';
import ChipGroup from './ChipGroup';
import CollapsedChoices from './CollapsedChoices';

type Props = { finder: HomeFinder; basis: PriceBasis };

/** 유형을 먼저 고른 공고는 모든 조건을 접고, 그 밖에는 예산과 입주 시기를 펼쳐 둔다. */
export default function HomeFilterFields({ finder, basis }: Props) {
  const { group, areas, filters, budget, regionOptions, supplyOptions, asksMoveIn } = finder;
  const folded = [
    group && budget && '예산',
    areas.length > 0 && '면적',
    regionOptions.length > 1 && '지역',
    supplyOptions.length > 1 && '공급 유형',
  ].filter(Boolean);

  return (
    <div className="mt-5 grid gap-5 empty:hidden">
      {!group && budget && <BudgetFilter finder={finder} basis={basis} />}
      {asksMoveIn && (
        <div className="grid gap-2">
          <p className="text-[0.9375rem] font-semibold">언제 들어갈 수 있는 집인가요?</p>
          <ChipGroup
            label="입주 시기"
            options={[
              { value: null, label: '전체' },
              ...Object.values(MoveIn).map((value) => ({ value, label: MOVE_IN_LABELS[value] })),
            ]}
            isSelected={(value) => value === filters.moveIn}
            onSelect={finder.changeMoveIn}
          />
        </div>
      )}
      {folded.length > 0 && (
        <Collapsible className="grid gap-5">
          <CollapsibleTrigger className="group bg-hub-filter-surface hover:bg-hub-filter-hover focus-visible:outline-ring flex min-h-13 w-full cursor-pointer items-center justify-between gap-3 rounded-xl px-4 py-2 text-left text-[0.9375rem] font-semibold focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors">
            {folded.join('·')}으로 {group ? '고르기' : '더 좁히기'}
            <ChevronDown
              aria-hidden="true"
              className="text-hub-muted size-4.5 shrink-0 group-data-[state=open]:rotate-180"
            />
          </CollapsibleTrigger>
          <CollapsibleContent className="grid gap-5">
            {group && <BudgetFilter finder={finder} basis={basis} />}
            {areas.length > 0 && (
              <div className="grid gap-2">
                <p className="text-[0.9375rem] font-semibold">전용면적</p>
                <ChipGroup
                  label="전용면적"
                  options={[
                    { value: null, label: '전체' },
                    ...areas.map(({ id, label }) => ({ value: id, label })),
                  ]}
                  isSelected={(value) => value === (filters.area?.id ?? null)}
                  onSelect={finder.changeArea}
                />
              </div>
            )}
            <CollapsedChoices
              label="지역"
              options={regionOptions}
              selected={filters.regions}
              onToggle={finder.toggleRegion}
            />
            <CollapsedChoices
              label="공급 유형"
              options={supplyOptions}
              selected={filters.supplies}
              onToggle={finder.toggleSupply}
            />
          </CollapsibleContent>
        </Collapsible>
      )}
    </div>
  );
}
