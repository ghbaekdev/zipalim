import { useState } from 'react';

import { daysAway } from '../lib/agendaText';
import type { AgendaDay, AgendaRow } from '../lib/calendarAgenda';
import { dayLabel } from '../lib/calendarDayText';
import AgendaCards from './AgendaCards';
import AgendaFold from './AgendaFold';
import AgendaMoreButton from './AgendaMoreButton';
import AgendaSection from './AgendaSection';

type Props = {
  day: AgendaDay;
  today: string;
  /** 직접 고른 날이면 시작과 마감을 모두 편다 */
  expanded: boolean;
};

/** 처음에 보여주는 시작 공고 수 */
const PREVIEW = 4;
/** 접은 마감 줄에 이름을 적는 공고 수 */
const NAMED = 2;

/** 그날 시작하는 공고와 마감하는 공고. */
export default function AgendaDaySection({ day, today, expanded }: Props) {
  const [showsAll, setShowsAll] = useState(expanded);
  const { date, mine, opens, closes } = day;
  const shown = showsAll ? opens : opens.slice(0, PREVIEW);
  const names = closes.slice(0, NAMED).map(({ notice }) => notice.name);
  const more = closes.length - names.length;
  const [monthDay, weekday] = splitDay(date);

  return (
    <AgendaSection
      id={`agenda-${date}`}
      title={monthDay}
      description={`${weekday} · ${daysAway(date, today)}`}
    >
      {mine.length > 0 && <Cards title="내 관심 공고" rows={mine} />}
      {opens.length > 0 && <Cards title={`접수 시작 ${opens.length}건`} rows={shown} />}
      <AgendaMoreButton count={opens.length - shown.length} onClick={() => setShowsAll(true)} />
      {closes.length > 0 && (
        <AgendaFold
          defaultOpen={expanded}
          count={closes.length}
          title={
            <>
              <span className="text-hub-urgent-ink">이날 마감</span>
              <span className="text-hub-muted mt-0.5 line-clamp-1 text-sm font-normal">
                {names.join(', ')}
                {more > 0 && ` 외 ${more}건`}
              </span>
            </>
          }
        >
          <AgendaCards rows={closes} />
        </AgendaFold>
      )}
    </AgendaSection>
  );
}

/** '12월 15일 화요일' → ['12월 15일', '화요일'] */
function splitDay(date: string) {
  const label = dayLabel(date);
  const at = label.lastIndexOf(' ');
  return [label.slice(0, at), label.slice(at + 1)];
}

type CardsProps = { title: string; rows: AgendaRow[] };

function Cards({ title, rows }: CardsProps) {
  return (
    <div className="grid gap-2">
      <h3 className="text-hub-filter-blue px-1 text-sm font-bold tabular-nums">{title}</h3>
      <AgendaCards rows={rows} />
    </div>
  );
}
