import { MapPin, Star } from 'lucide-react';
import Link from 'next/link';

import MatchLine from '@/features/housing-map/ui/MatchLine';

import { cn } from '@/shared/lib/cn';

import { periodText } from '../lib/agendaText';
import type { AgendaRow } from '../lib/calendarAgenda';

type Props = AgendaRow & {
  /** 남은 날을 적을지. 날짜별 목록은 날짜가 이미 적혀 있어 뺀다 */
  showCountdown?: boolean;
};

/** 캘린더 목록의 공고 한 줄. 상세와 같은 금액·남은 날·조건 결과를 보여준다. */
export default function AgendaNoticeRow({ notice, label, showCountdown }: Props) {
  const { countdown } = notice;
  return (
    <li className="group relative flex items-start gap-1 py-4">
      <div className="min-w-0 flex-1">
        <div className="mb-1 flex min-h-6 items-center justify-between gap-2 text-[0.8125rem] font-bold">
          <span className="text-hub-filter-blue flex min-w-0 items-center gap-1">
            {notice.saved && (
              <>
                <Star aria-hidden="true" className="size-3.5 shrink-0 fill-current" />
                <span className="sr-only">관심 공고</span>
              </>
            )}
            <span className="truncate">
              {label ??
                [notice.kind, notice.typeLabel, showCountdown && notice.status]
                  .filter(Boolean)
                  .join(' · ')}
            </span>
          </span>
          {showCountdown && countdown && (
            <span
              className={cn(
                'shrink-0 rounded-lg px-2 py-0.5 tabular-nums',
                countdown.urgent
                  ? 'bg-hub-urgent-surface text-hub-urgent-ink'
                  : 'bg-hub-filter-blue-surface text-hub-blue-ink',
              )}
            >
              {[countdown.label, countdown.text].filter(Boolean).join(' ')}
            </span>
          )}
        </div>
        <p className="text-base leading-snug font-bold tracking-[-0.01em]">
          {/* 줄 전체가 상세로 가는 링크다. 지도 링크만 그 위에 올린다. */}
          <Link href={notice.href} prefetch={false} className="after:absolute after:inset-0">
            <span className="line-clamp-2 group-hover:underline group-hover:underline-offset-4">
              {notice.title}
            </span>
          </Link>
        </p>
        {notice.price && (
          <p className="mt-1 text-[0.9375rem] font-semibold tabular-nums">{notice.price}</p>
        )}
        <p className="text-hub-muted mt-0.5 text-sm leading-relaxed tabular-nums">
          {[periodText(notice), notice.location].filter(Boolean).join(' · ')}
        </p>
        <MatchLine notice={notice} className="mt-1" />
      </div>
      {notice.mapHref && (
        <Link
          href={notice.mapHref}
          prefetch={false}
          aria-label={`${notice.title} 지도에서 보기`}
          title="지도에서 보기"
          className="text-hub-muted hover:bg-hub-filter-hover relative -mr-2 grid size-11 shrink-0 place-items-center self-center rounded-xl"
        >
          <MapPin aria-hidden="true" className="size-4.5" />
        </Link>
      )}
    </li>
  );
}
