import { ChevronDown } from 'lucide-react';
import type { ReactNode } from 'react';

type Props = {
  /** 이 섹션으로 이동할 id. 보이는 쪽이 이미 id를 가졌으면 비운다. */
  id?: string;
  title: string;
  /** 이미 h3 아래에 있으면 h4 */
  heading?: 'h3' | 'h4';
  /** 본문 첫 줄에 놓는 원문 링크. 보이는 쪽에 이미 있으면 비운다. */
  source?: ReactNode;
  children: ReactNode;
};

/** 눌러서 펼치는 섹션. 접혀 있어도 본문은 첫 HTML에 있다. */
export default function FoldedSection({
  id,
  title,
  heading: Heading = 'h3',
  source,
  children,
}: Props) {
  return (
    <details id={id} className="border-hub-canvas scroll-mt-4 border-t">
      <summary className="flex min-h-13 cursor-pointer list-none items-center justify-between gap-3 py-2 [&::-webkit-details-marker]:hidden">
        <Heading className="text-[0.9375rem] font-bold">{title}</Heading>
        <ChevronDown
          aria-hidden="true"
          className="text-hub-subtle size-5 shrink-0 motion-safe:transition-transform [details[open]>summary>&]:rotate-180"
        />
      </summary>
      <div className="pb-5">
        {source}
        {children}
      </div>
    </details>
  );
}
