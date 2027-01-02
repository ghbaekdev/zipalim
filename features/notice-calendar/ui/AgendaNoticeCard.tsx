import { MapPin, Star } from 'lucide-react';
import Link from 'next/link';

import MatchLine from '@/features/housing-map/ui/MatchLine';

import { shortRegion } from '@/entities/housing-notices/lib/shortRegion';

import { cn } from '@/shared/lib/cn';

import { periodText } from '../lib/agendaText';
import type { AgendaRow } from '../lib/calendarAgenda';

type Props = AgendaRow & {
  /** 남은 날을 적을지. 날짜별 목록은 날짜가 이미 적혀 있어 뺀다 */
  showCountdown?: boolean;
};

/** 캘린더 목록의 공고 한 장. 홈 카드처럼 동네와 금액을 크게 적는다. */
export default function AgendaNoticeCard({ notice, label, showCountdown }: Props) {
  const { countdown, mapHref, saved, kind, typeLabel } = notice;
  return (
    <li
      className={cn(
        'group hub-card hover:bg-hub-card-hover relative flex min-w-0 flex-col gap-2.5 px-4 py-4.5 motion-safe:transition-colors sm:p-5',
        // 카드가 하나거나 홀수의 마지막이면 두 칸을 쓴다.
        'last:odd:col-span-2',
      )}
    >
      <div
        className={cn(
          'flex min-h-6 flex-wrap items-center gap-x-2 gap-y-1.5 text-[0.8125rem] font-bold',
          mapHref && 'pr-7',
        )}
      >
        {saved && (
          <span className="text-hub-accent">
            <Star aria-hidden="true" className="size-3.5 fill-current" />
            <span className="sr-only">관심 공고</span>
          </span>
        )}
        {showCountdown && (
          <span
            className={cn(
              'rounded-lg px-2 py-1 tabular-nums',
              countdown
                ? countdown.urgent
                  ? 'bg-hub-urgent-surface text-hub-urgent-ink'
                  : 'bg-hub-filter-blue-surface text-hub-blue-ink'
                : 'bg-hub-canvas text-hub-muted',
            )}
          >
            {countdown
              ? [countdown.label, countdown.text].filter(Boolean).join(' ')
              : notice.status}
          </span>
        )}
        {label && <span className="text-hub-filter-blue">{label}</span>}
        <span className="text-hub-muted font-semibold">{typeLabel ?? kind}</span>
      </div>
      <p className="grid gap-0.5">
        {/* 카드 전체가 상세로 가는 링크다. 지도 링크만 그 위에 올린다. */}
        <Link
          href={notice.href}
          prefetch={false}
          className="grid gap-0.5 after:absolute after:inset-0 after:rounded-[inherit]"
        >
          <span className="text-[1.0625rem] leading-tight font-extrabold tracking-tight sm:text-lg">
            {shortRegion(notice.location) || '지역 확인 필요'}
          </span>
          <span className="text-hub-muted line-clamp-2 text-sm leading-snug">{notice.name}</span>
        </Link>
      </p>
      {notice.prices.length > 0 && (
        <p className="grid gap-0.5">
          {notice.prices.map((price) => (
            <span key={price.label} className="flex flex-wrap items-baseline gap-x-1.5">
              <span className="text-hub-subtle text-[0.8125rem]">{price.label}</span>
              <span className="text-[0.9375rem] font-bold tracking-tight tabular-nums sm:text-base">
                {price.amount}
              </span>
            </span>
          ))}
        </p>
      )}
      <p className="text-hub-subtle text-[0.8125rem] leading-normal tabular-nums">
        {periodText(notice)}
      </p>
      <MatchLine notice={notice} />
      {mapHref && (
        <Link
          href={mapHref}
          prefetch={false}
          aria-label={`${notice.name} 지도에서 보기`}
          title="지도에서 보기"
          className="text-hub-muted hover:bg-hub-filter-hover absolute top-2 right-1 grid size-11 place-items-center rounded-xl sm:top-2.5 sm:right-2"
        >
          <MapPin aria-hidden="true" className="size-4.5" />
        </Link>
      )}
    </li>
  );
}
