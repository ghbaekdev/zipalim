import { dayLabel } from '../lib/calendarDayText';
import type { CalendarNotice } from '../model/types';
import AgendaFold from './AgendaFold';
import AgendaNoticeRow from './AgendaNoticeRow';
import AgendaSection from './AgendaSection';

type Props = { today: string; open: CalendarNotice[]; always: CalendarNotice[] };

const listClass = 'divide-hub-canvas divide-y';

/** 오늘 접수 중인 공고. 마감이 빠른 순이고, 선착순·상시 접수는 접어 둔다. */
export default function AgendaTodaySection({ today, open, always }: Props) {
  const count = open.length + always.length;
  return (
    <AgendaSection id="agenda-today" title="오늘" description={dayLabel(today)}>
      {count > 0 ? (
        <p className="text-hub-filter-blue text-sm font-bold tabular-nums">
          접수 중 {count}건 · 마감 빠른 순
        </p>
      ) : (
        <p className="text-hub-muted py-3 text-[0.9375rem]">지금 접수 중인 공고가 없어요.</p>
      )}
      {open.length > 0 && (
        <ul className={listClass}>
          {open.map((notice) => (
            <AgendaNoticeRow key={notice.key} notice={notice} label={null} showCountdown />
          ))}
        </ul>
      )}
      {always.length > 0 && (
        <AgendaFold title="선착순·상시 접수" count={always.length}>
          <ul className={listClass}>
            {always.map((notice) => (
              <AgendaNoticeRow key={notice.key} notice={notice} label={null} showCountdown />
            ))}
          </ul>
        </AgendaFold>
      )}
    </AgendaSection>
  );
}
