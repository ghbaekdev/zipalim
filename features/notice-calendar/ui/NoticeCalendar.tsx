'use client';

import { useRouter, useSearchParams } from 'next/navigation';
import { startTransition, useOptimistic, useRef } from 'react';

import {
  conditionsEntryPath,
  ConditionsOrigin,
} from '@/features/household-profiles/lib/conditionsOrigin';
import ConditionsInvite from '@/features/household-profiles/ui/ConditionsInvite';

import { loginPath } from '@/shared/lib/auth/loginPath';

import { agendaDays } from '../lib/calendarAgenda';
import {
  calendarHref,
  calendarSearchParams,
  clearCalendarFilters,
  filterCalendarNotices,
  hasCalendarFilter,
  moveToMonth,
  shiftDate,
  toCalendarSearch,
  usableCalendarView,
} from '../lib/calendarSearchParams';
import type { CalendarView } from '../lib/calendarSearchParams';
import { coversMonth } from '../lib/noticesForMonth';
import type { CalendarNotice } from '../model/types';
import CalendarAgenda from './CalendarAgenda';
import CalendarFilters from './CalendarFilters';
import CalendarPicker from './CalendarPicker';
import SavedSchedule from './SavedSchedule';

type Props = {
  notices: CalendarNotice[];
  /** 지난달 가운데 일정을 받은 달(YYYY-MM). 이번 달부터는 늘 있다. */
  loadedMonth: string;
  /** 일정이 있는 가장 이른 달과 늦은 달 */
  range: { from: string; to: string };
  /** 한국 날짜(YYYY-MM-DD) */
  today: string;
  signedIn: boolean;
  hasConditions: boolean;
  /** 맞춤 조건을 불러오지 못했는지 */
  conditionsFailed: boolean;
  /** 관심 공고를 불러오지 못했는지 */
  savedFailed: boolean;
};

/** 넓은 화면의 캘린더는 스크롤이 거의 없으니 잠시 둘러본 뒤에도 조건 입력을 권한다. */
const INVITE_AFTER_MS = 10_000;
/** 좁은 화면의 날짜 띠에 놓는 날 수 */
const STRIP_DAYS = 7;

export default function NoticeCalendar({
  notices,
  loadedMonth,
  range: months,
  today,
  signedIn,
  hasConditions,
  conditionsFailed,
  savedFailed,
}: Props) {
  const router = useRouter();
  const lastStripMonth = shiftDate(today, STRIP_DAYS - 1).slice(0, 7);
  const range = { ...months, to: months.to > lastStripMonth ? months.to : lastStripMonth };
  const savedVisible = signedIn && !savedFailed;
  const urlView = usableCalendarView(calendarSearchParams(useSearchParams(), today), {
    range,
    today,
    canFilterSaved: savedVisible,
    canFilterConditions: hasConditions && !conditionsFailed,
  });
  // 주소가 바뀌기를 기다리지 않고 먼저 그린다. 방향키로 달을 넘길 때 초점이 새 달의 날짜로 이어진다.
  const [view, setView] = useOptimistic(urlView);
  // 고른 날이 이번 7일 밖이면 띠를 그날부터 시작한다.
  const stripFrom =
    view.date >= today && view.date <= shiftDate(today, STRIP_DAYS - 1) ? today : view.date;
  const strip = Array.from({ length: STRIP_DAYS }, (_, index) => shiftDate(stripFrom, index));
  const list = useRef<HTMLDivElement>(null);
  const visibleNotices = filterCalendarNotices(notices, view);
  const days = agendaDays(visibleNotices);

  function changeView(next: CalendarView) {
    startTransition(() => {
      setView(next);
      router.replace(calendarHref(next, today), { scroll: false });
    });
  }

  function changeDate(date: string) {
    changeView({ ...view, month: date.slice(0, 7), date });
    // 펼친 달력에 밀려 목록이 화면 아래에 있으면 목록으로 내려간다.
    if (list.current && list.current.getBoundingClientRect().top > window.innerHeight * 0.7) {
      const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      list.current.scrollIntoView({ block: 'start', behavior: reduced ? 'auto' : 'smooth' });
    }
  }

  function resetFilters() {
    changeView(clearCalendarFilters(view));
  }

  return (
    <div className="grid min-w-0 gap-3 sm:gap-4">
      {!hasConditions && !conditionsFailed && (
        <ConditionsInvite
          continuePath={conditionsEntryPath(
            ConditionsOrigin.CALENDAR,
            toCalendarSearch(view, today),
          )}
          noticeRegions={notices.map((notice) => notice.regions)}
          origin={ConditionsOrigin.CALENDAR}
          revealAfterMs={INVITE_AFTER_MS}
        />
      )}
      <CalendarFilters
        view={view}
        today={today}
        signedIn={signedIn}
        hasConditions={hasConditions}
        conditionsFailed={conditionsFailed}
        savedFailed={savedFailed}
        onChange={changeView}
        onReset={resetFilters}
      />
      <div className="grid min-w-0 gap-3 sm:gap-4 lg:grid-cols-[minmax(0,1fr)_21.5rem] lg:gap-6">
        <div className="contents lg:sticky lg:top-4 lg:order-last lg:grid lg:gap-3 lg:self-start">
          <CalendarPicker
            days={days}
            strip={strip}
            month={view.month}
            date={view.date}
            range={range}
            today={today}
            onMonthChange={(month) => changeView(moveToMonth(view, month, today))}
            onDateChange={changeDate}
          />
          <div className="max-lg:order-last">
            <SavedSchedule
              notices={notices}
              today={today}
              loginHref={signedIn ? null : loginPath(calendarHref(view, today))}
              savedFailed={savedFailed}
            />
          </div>
        </div>
        <div ref={list} className="min-w-0 scroll-mt-4">
          <CalendarAgenda
            // 날을 바꾸면 펼친 것과 더 본 것을 처음으로 돌린다.
            key={view.date}
            notices={visibleNotices}
            days={days}
            date={view.date}
            today={today}
            loading={!coversMonth(view.month, loadedMonth, today)}
            filtered={hasCalendarFilter(view)}
            onToday={() => changeDate(today)}
            onReset={resetFilters}
          />
        </div>
      </div>
    </div>
  );
}
