import { RotateCcw } from 'lucide-react';
import { useState } from 'react';

import Button from '@/shared/ui/Button';
import LoadingSkeleton from '@/shared/ui/LoadingSkeleton';

import type { AgendaDay } from '../lib/calendarAgenda';
import { listedDays, openNotices } from '../lib/calendarAgenda';
import { dayLabel } from '../lib/calendarDayText';
import type { CalendarNotice } from '../model/types';
import AgendaDaySection from './AgendaDaySection';
import AgendaTodaySection from './AgendaTodaySection';

type Props = {
  /** 필터를 거친 공고 */
  notices: CalendarNotice[];
  days: ReadonlyMap<string, AgendaDay>;
  /** 고른 날 YYYY-MM-DD */
  date: string;
  today: string;
  /** 지난달의 일정을 기다리는 중인지 */
  loading: boolean;
  filtered: boolean;
  onToday: () => void;
  onReset: () => void;
};

/** 한 번에 보여주는 날 수 */
const PAGE = 4;

/** 날짜별 공고 목록. 오늘이면 접수 중인 공고부터, 다른 날을 고르면 그날부터 보여준다. */
export default function CalendarAgenda({
  notices,
  days,
  date,
  today,
  loading,
  filtered,
  onToday,
  onReset,
}: Props) {
  const [limit, setLimit] = useState(PAGE);
  const isToday = date === today;
  const { open, always } = openNotices(notices, today);
  const listed = listedDays(days, date, today);
  const shown = listed.slice(0, limit);
  // 1일은 달만 고른 것과 같아 그날이 비어도 따로 알리지 않는다.
  const emptyDay = !isToday && !days.has(date) && !date.endsWith('-01');
  const empty = isToday ? !open.length && !always.length && !listed.length : !listed.length;

  return (
    <div className="grid min-w-0 content-start gap-6">
      {!isToday && (
        <Button
          type="button"
          onClick={onToday}
          className="text-hub-blue-ink inline-flex min-h-11 cursor-pointer items-center gap-1.5 justify-self-start rounded-xl px-1 text-[0.9375rem] font-bold hover:underline"
        >
          <RotateCcw aria-hidden="true" className="size-4" />
          오늘로 돌아가기
        </Button>
      )}
      {loading ? (
        <div className="hub-card px-5 py-3">
          <LoadingSkeleton label="공고 일정을 불러오는 중이에요." variant="preview" />
        </div>
      ) : empty ? (
        <div
          role="status"
          className="hub-card grid justify-items-center gap-3 px-5 py-12 text-center text-[0.9375rem]"
        >
          <p className="font-semibold">
            {filtered
              ? '조건에 맞는 일정이 없어요.'
              : emptyDay
                ? `${dayLabel(date)}에는 시작하거나 마감하는 공고가 없어요.`
                : '예정된 일정이 없어요.'}
          </p>
          {filtered && (
            <Button
              type="button"
              variant="secondary"
              className="min-h-11 cursor-pointer rounded-xl px-4 font-semibold"
              onClick={onReset}
            >
              필터 지우기
            </Button>
          )}
        </div>
      ) : (
        <>
          {isToday && <AgendaTodaySection today={today} open={open} always={always} />}
          {emptyDay && (
            <p role="status" className="text-hub-muted px-1 text-[0.9375rem]">
              {dayLabel(date)}에는 일정이 없어요. 가까운 날부터 보여드려요.
            </p>
          )}
          {shown.map((day) => (
            <AgendaDaySection key={day.date} day={day} today={today} expanded={day.date === date} />
          ))}
          {listed.length > limit && (
            <Button
              type="button"
              variant="secondary"
              className="min-h-13 w-full cursor-pointer rounded-xl bg-white font-bold"
              onClick={() => setLimit(limit + PAGE)}
            >
              다음 일정 더 보기
            </Button>
          )}
        </>
      )}
    </div>
  );
}
