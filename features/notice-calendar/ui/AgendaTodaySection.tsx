import { useState } from 'react';

import type { AgendaRow } from '../lib/calendarAgenda';
import { dayLabel } from '../lib/calendarDayText';
import type { CalendarNotice } from '../model/types';
import AgendaCards from './AgendaCards';
import AgendaFold from './AgendaFold';
import AgendaMoreButton from './AgendaMoreButton';
import AgendaSection from './AgendaSection';

type Props = { today: string; open: CalendarNotice[]; always: CalendarNotice[] };

/** 처음에 보여주는 접수 중 공고 수 */
const PREVIEW = 6;

const toRows = (notices: CalendarNotice[]): AgendaRow[] =>
  notices.map((notice) => ({ notice, label: null }));

/** 오늘 접수 중인 공고. 마감이 빠른 순이고, 선착순·상시 접수는 접어 둔다. */
export default function AgendaTodaySection({ today, open, always }: Props) {
  const [showsAll, setShowsAll] = useState(false);
  const shown = showsAll ? open : open.slice(0, PREVIEW);
  const count = open.length + always.length;
  return (
    <AgendaSection id="agenda-today" title="오늘" description={dayLabel(today)}>
      {count > 0 ? (
        <p className="text-hub-filter-blue px-1 text-sm font-bold tabular-nums">
          접수 중 {count}건 · 마감 빠른 순
        </p>
      ) : (
        <p className="hub-card text-hub-muted p-5 text-[0.9375rem]">
          지금 접수 중인 공고가 없어요.
        </p>
      )}
      {shown.length > 0 && <AgendaCards rows={toRows(shown)} showCountdown />}
      <AgendaMoreButton count={open.length - shown.length} onClick={() => setShowsAll(true)} />
      {always.length > 0 && (
        <AgendaFold title="선착순·상시 접수" count={always.length}>
          <AgendaCards rows={toRows(always)} showCountdown />
        </AgendaFold>
      )}
    </AgendaSection>
  );
}
