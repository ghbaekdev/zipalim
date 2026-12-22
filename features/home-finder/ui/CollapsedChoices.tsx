import { ChevronDown } from 'lucide-react';

import Collapsible, { CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/Collapsible';

import ChipGroup from './ChipGroup';

type Props = {
  label: string;
  options: string[];
  selected: string[];
  onToggle: (value: string) => void;
};

/** 접어 두고 고른 값만 한 줄로 보여주는 여러 개 선택. 고를 것이 하나뿐이면 그리지 않는다. */
export default function CollapsedChoices({ label, options, selected, onToggle }: Props) {
  if (options.length < 2) return null;
  return (
    <Collapsible className="grid gap-2">
      <CollapsibleTrigger className="group bg-hub-filter-surface hover:bg-hub-filter-hover focus-visible:outline-ring flex min-h-13 w-full cursor-pointer items-center gap-3 rounded-xl px-4 py-2 text-[0.9375rem] focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:transition-colors">
        <span className="text-hub-muted shrink-0 font-semibold">{label}</span>
        <span className="min-w-0 flex-1 truncate text-right font-semibold">
          {summary(selected)}
        </span>
        <ChevronDown
          aria-hidden="true"
          className="text-hub-muted size-4.5 shrink-0 group-data-[state=open]:rotate-180"
        />
      </CollapsibleTrigger>
      <CollapsibleContent>
        <ChipGroup
          label={label}
          options={options.map((value) => ({ value, label: value }))}
          isSelected={(value) => selected.includes(value)}
          onSelect={onToggle}
        />
      </CollapsibleContent>
    </Collapsible>
  );
}

function summary(selected: string[]) {
  if (!selected.length) return '전체';
  return selected.length > 2 ? `${selected[0]} 외 ${selected.length - 1}개` : selected.join(', ');
}
