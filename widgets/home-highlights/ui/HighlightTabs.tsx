'use client';

import { type ReactNode, useState } from 'react';

import { cn } from '@/shared/lib/cn';

import type { HighlightSection } from '../model/types';

type Props = {
  tabs: { section: HighlightSection; label: string; total: number; panel: ReactNode }[];
};

/** 마감 임박·곧 시작·새 공고 가운데 하나만 보여준다. 나머지도 `hidden`으로 첫 HTML에 남긴다. */
export default function HighlightTabs({ tabs }: Props) {
  const [picked, setPicked] = useState(tabs[0].section);
  // 로그인 정보를 읽은 뒤 고른 묶음이 사라지면 첫 묶음으로 돌아간다.
  const current = tabs.some(({ section }) => section === picked) ? picked : tabs[0].section;

  return (
    <>
      <div
        role="group"
        aria-label="공고 묶음"
        className="bg-hub-line flex gap-0.5 rounded-2xl p-1 sm:w-fit"
      >
        {tabs.map(({ section, label, total }) => {
          const selected = section === current;
          return (
            <button
              key={section}
              type="button"
              aria-pressed={selected}
              onClick={() => setPicked(section)}
              className={cn(
                'focus-visible:outline-ring min-h-12 min-w-0 flex-1 cursor-pointer rounded-xl px-1 text-[0.9375rem] font-bold whitespace-nowrap focus-visible:outline-2 motion-safe:transition-colors sm:px-7',
                selected ? 'text-hub-ink bg-white' : 'text-hub-muted hover:text-hub-ink',
              )}
            >
              {label}{' '}
              <span className={cn('tabular-nums', selected && 'text-primary')}>{total}</span>
              <span className="sr-only">건</span>
            </button>
          );
        })}
      </div>
      {tabs.map(({ section, panel }) => (
        <div key={section} hidden={section !== current}>
          {panel}
        </div>
      ))}
    </>
  );
}
