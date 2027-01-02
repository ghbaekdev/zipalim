import CalendarConnectLink from '@/features/calendar-feeds/ui/CalendarConnectLink';
import { calendarSummary } from '@/features/notice-calendar/lib/agendaText';
import { agendaDays, openNotices } from '@/features/notice-calendar/lib/calendarAgenda';
import type { CalendarNotice } from '@/features/notice-calendar/model/types';
import NoticeCalendar from '@/features/notice-calendar/ui/NoticeCalendar';

import PageHeading from '@/shared/ui/PageHeading';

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
  /** 청약홈 공고를 불러오지 못해 공급기관 공고만 있는지 */
  applyhomeMissing: boolean;
};

export default function NoticeCalendarView({ applyhomeMissing, ...calendar }: Props) {
  const { notices, today } = calendar;
  const { open, always } = openNotices(notices, today);
  const summary = calendarSummary(open.length + always.length, agendaDays(notices).values(), today);

  return (
    <main className="hub-page">
      <div className="hub-container hub-page-content">
        <PageHeading title="공고 캘린더" description={summary}>
          <CalendarConnectLink signedIn={calendar.signedIn} />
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
