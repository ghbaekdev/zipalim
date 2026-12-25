'use client';

import { Star } from 'lucide-react';

import { cn } from '@/shared/lib/cn';

import { describeMapNotice, noticeTiming } from '../lib/describeMapNotice';
import { nearestStation } from '../lib/stationLabel';
import type { MapNotice } from '../model/types';
import MatchLine from './MatchLine';
import StationLine from './StationLine';

type Props = {
  entries: { notice: MapNotice }[];
  /** 핀에 마우스를 올린 공고. 그 줄도 강조한다. */
  hovered: string | null;
  onHover: (key: string | null) => void;
  onSelect: (key: string) => void;
};

/** 지도 화면 왼쪽(모바일은 시트)의 공고 목록. 줄 전체가 버튼이다. */
export default function MapNoticeList({ entries, hovered, onHover, onSelect }: Props) {
  return (
    <ul className="divide-hub-canvas divide-y md:px-2">
      {entries.map(({ notice }) => {
        const timing = noticeTiming(notice);
        const [first, second] = describeMapNotice(notice);
        const station = nearestStation(notice.places);
        return (
          <li key={notice.key}>
            <button
              type="button"
              data-notice={notice.key}
              onClick={() => onSelect(notice.key)}
              onPointerEnter={() => onHover(notice.key)}
              onPointerLeave={() => onHover(null)}
              onFocus={() => onHover(notice.key)}
              onBlur={() => onHover(null)}
              className={cn(
                'hover:bg-hub-card-hover focus-visible:bg-hub-card-hover block w-full cursor-pointer px-5 py-3.5 text-left focus-visible:-outline-offset-2 md:rounded-2xl md:px-3',
                hovered === notice.key && 'bg-hub-card-hover',
              )}
            >
              <span className="text-hub-filter-blue mb-1 flex min-h-6 items-center justify-between gap-2 text-[13px] font-bold tabular-nums">
                <span className="flex min-w-0 items-center gap-1">
                  {notice.saved && (
                    <>
                      <Star aria-hidden="true" className="size-3.5 shrink-0 fill-current" />
                      <span className="sr-only">관심 공고</span>
                    </>
                  )}
                  <span className="truncate">
                    {[notice.kind, notice.typeLabel, notice.statusText ?? notice.status]
                      .filter(Boolean)
                      .join(' · ')}
                  </span>
                </span>
                {timing && (
                  <span
                    className={cn(
                      'shrink-0 rounded-lg px-2 py-0.5',
                      timing.urgent
                        ? 'bg-hub-urgent-surface text-hub-urgent-ink'
                        : 'bg-hub-filter-blue-surface',
                    )}
                  >
                    {[timing.label, timing.text].filter(Boolean).join(' ')}
                  </span>
                )}
              </span>
              <span className="mb-1 block text-base leading-snug font-bold tracking-[-0.01em]">
                {notice.title}
              </span>
              {first && (
                <span className="text-hub-muted block text-sm leading-relaxed">{first}</span>
              )}
              {second && (
                <span className="text-hub-muted block text-sm leading-relaxed">{second}</span>
              )}
              {station && <StationLine station={station} compact className="mt-1.5" />}
              <MatchLine notice={notice} className="mt-1.5" />
            </button>
          </li>
        );
      })}
    </ul>
  );
}
