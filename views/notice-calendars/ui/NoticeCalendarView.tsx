import { CalendarDays, ChevronRight } from 'lucide-react';
import Link from 'next/link';

import { calendarSummary } from '@/features/notice-calendar/lib/agendaText';
import { agendaDays, openNotices } from '@/features/notice-calendar/lib/calendarAgenda';
import type { CalendarNotice } from '@/features/notice-calendar/model/types';
import NoticeCalendar from '@/features/notice-calendar/ui/NoticeCalendar';

import { loginPath } from '@/shared/lib/auth/loginPath';
import PageHeading from '@/shared/ui/PageHeading';

type Props = {
  notices: CalendarNotice[];
  /** 한국 날짜(YYYY-MM-DD) */
  today: string;
  signedIn: boolean;
  hasConditions: boolean;
  /** 맞춤 조건을 불러오지 못했는지 */
  conditionsFailed: boolean;
  /** 관심 공고를 불러오지 못했는지 */
  savedFailed: boolean;
  /** 청약홈 공고를 불러오지 못해 공급기관 공고만 있는지 */
  applyhomeMissing: boolean;
};

const calendarFeedPath = '/my-page?tab=calendar';

export default function NoticeCalendarView({ applyhomeMissing, ...calendar }: Props) {
  const { notices, today } = calendar;
  const { open, always } = openNotices(notices, today);
  const summary = calendarSummary(open.length + always.length, agendaDays(notices).values(), today);

  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content">
        <PageHeading title="공고 캘린더" description={summary}>
          <Link
            href={calendar.signedIn ? calendarFeedPath : loginPath(calendarFeedPath)}
            className="text-hub-blue-ink sm:bg-hub-filter-blue-surface sm:hover:bg-hub-filter-blue-hover inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-bold max-sm:-my-2 max-sm:hover:underline sm:min-h-12 sm:rounded-[0.875rem] sm:px-4.5"
          >
            <CalendarDays aria-hidden="true" className="size-4 max-sm:hidden" />
            내 캘린더에 연결
            <ChevronRight aria-hidden="true" className="-ml-1.5 size-4 sm:hidden" />
          </Link>
        </PageHeading>
        {applyhomeMissing && (
          <p role="status" className="hub-card mb-3 px-5 py-4 text-sm sm:mb-4 sm:px-8">
            청약홈 공고를 불러오지 못했어요. 공급기관 공고만 보여드려요.
          </p>
        )}
        <NoticeCalendar {...calendar} />
      </div>
    </main>
  );
}
