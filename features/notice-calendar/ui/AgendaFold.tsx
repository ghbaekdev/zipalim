import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

import Collapsible, { CollapsibleContent, CollapsibleTrigger } from '@/shared/ui/Collapsible';

type Props = { title: ReactNode; count: number; defaultOpen?: boolean; children: ReactNode };

/** 눌러서 펴는 공고 묶음 */
export default function AgendaFold({ title, count, defaultOpen, children }: Props) {
  return (
    <Collapsible defaultOpen={defaultOpen} className="mt-2">
      <CollapsibleTrigger className="group bg-hub-canvas hover:bg-hub-filter-hover focus-visible:outline-ring flex min-h-13 w-full cursor-pointer items-center justify-between gap-3 rounded-[0.875rem] px-4 py-2 text-left text-[0.9375rem] font-bold focus-visible:outline-2 focus-visible:outline-offset-2">
        <span className="min-w-0">{title}</span>
        <span className="text-hub-muted flex shrink-0 items-center gap-1.5 tabular-nums">
          {count}건
          <ChevronDown
            aria-hidden="true"
            className="size-4 transition-transform group-data-[state=open]:rotate-180 motion-reduce:transition-none"
          />
        </span>
      </CollapsibleTrigger>
      <CollapsibleContent>{children}</CollapsibleContent>
    </Collapsible>
  );
}
