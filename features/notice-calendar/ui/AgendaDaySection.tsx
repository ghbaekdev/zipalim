import { useState } from 'react';

import { cn } from '@/shared/lib/cn';
import Button from '@/shared/ui/Button';

import { daysAway } from '../lib/agendaText';
import type { AgendaDay, AgendaRow } from '../lib/calendarAgenda';
import { dayLabel } from '../lib/calendarDayText';
import AgendaFold from './AgendaFold';
import AgendaNoticeRow from './AgendaNoticeRow';
import AgendaSection from './AgendaSection';

type Props = {
  day: AgendaDay;
  today: string;
  /** 직접 고른 날이면 시작과 마감을 모두 편다 */
  expanded: boolean;
};

/** 처음에 보여주는 시작 공고 수 */
const PREVIEW = 3;
/** 접은 마감 줄에 이름을 적는 공고 수 */
const NAMED = 2;

/** 그날 시작하는 공고와 마감하는 공고. */
export default function AgendaDaySection({ day, today, expanded }: Props) {
  const [showsAll, setShowsAll] = useState(expanded);
  const { date, mine, opens, closes } = day;
  const hidden = showsAll ? 0 : Math.max(0, opens.length - PREVIEW);
  const names = closes.slice(0, NAMED).map(({ notice }) => notice.title);
  const more = closes.length - names.length;
  const [monthDay, weekday] = splitDay(date);

  return (
    <AgendaSection
      id={`agenda-${date}`}
      title={monthDay}
      description={`${weekday} · ${daysAway(date, today)}`}
    >
      {mine.length > 0 && <Rows title="내 관심 공고" rows={mine} />}
      {opens.length > 0 && (
        <Rows
          title={`접수 시작 ${opens.length}건`}
          rows={hidden ? opens.slice(0, PREVIEW) : opens}
          className={cn(mine.length > 0 && 'mt-4')}
        />
      )}
      {hidden > 0 && (
        <Button
          type="button"
          variant="secondary"
          className="min-h-12 w-full cursor-pointer rounded-xl font-bold"
          onClick={() => setShowsAll(true)}
        >
          {hidden}건 더 보기
        </Button>
      )}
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
          <Rows title={null} rows={closes} />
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

type RowsProps = { title: string | null; rows: AgendaRow[]; className?: string };

function Rows({ title, rows, className }: RowsProps) {
  return (
    <div className={className}>
      {title && <h3 className="text-hub-filter-blue text-sm font-bold tabular-nums">{title}</h3>}
      <ul className="divide-hub-canvas divide-y">
        {rows.map(({ notice, label }) => (
          <AgendaNoticeRow key={`${notice.key}-${label}`} notice={notice} label={label} />
        ))}
      </ul>
    </div>
  );
}
