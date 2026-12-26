import { ChevronDown, ChevronLeft, ChevronRight, Star } from 'lucide-react';
import { createContext, useContext, useState } from 'react';
import { DayButton, DayPicker } from 'react-day-picker';
import type { DayButtonProps } from 'react-day-picker';
import { ko } from 'react-day-picker/locale/ko';

import { WEEKDAYS } from '@/shared/lib/calendarDate';
import { cn } from '@/shared/lib/cn';
import Button from '@/shared/ui/Button';

import { dayCellLabel } from '../lib/agendaText';
import type { AgendaDay } from '../lib/calendarAgenda';
import { monthLabel } from '../lib/calendarDayText';
import { shiftMonth } from '../lib/calendarSearchParams';
import { toDateText, toLocalDate } from '../lib/localDate';

type Props = {
  days: ReadonlyMap<string, AgendaDay>;
  /** 좁은 화면의 띠에 놓을 날 */
  strip: string[];
  /** YYYY-MM */
  month: string;
  /** 고른 날 YYYY-MM-DD */
  date: string;
  range: { from: string; to: string };
  today: string;
  onMonthChange: (month: string) => void;
  onDateChange: (date: string) => void;
};

const MONTH_ID = 'calendar-picker-month';
const navButtonClass =
  'text-hub-muted enabled:hover:bg-hub-filter-surface grid size-11 cursor-pointer place-items-center rounded-xl disabled:cursor-not-allowed disabled:opacity-35';

const toMonthDate = (month: string) => toLocalDate(`${month}-01`);
/** 관심 공고의 일정이 있는 날 */
const hasSaved = (day: AgendaDay | undefined) =>
  Boolean(day?.mine.length || day?.opens.some(({ notice }) => notice.saved));

// DayPicker에 넘기는 컴포넌트는 매번 새로 만들면 칸이 다시 붙어 초점을 잃는다. 밖에 두고 내용은 context로 받는다.
const CellContext = createContext<{ days: ReadonlyMap<string, AgendaDay>; today: string }>({
  days: new Map(),
  today: '',
});
const components = { DayButton: PickerCell };

/** 날짜 고르기. 좁은 화면은 7일 띠와 펼치는 달력, 넓은 화면은 작은 달력이다. */
export default function CalendarPicker({
  days,
  strip,
  month,
  date,
  range,
  today,
  onMonthChange,
  onDateChange,
}: Props) {
  const [open, setOpen] = useState(false);

  return (
    <section aria-label="날짜 고르기" className="hub-card p-2.5 lg:p-4.5">
      <div className="grid grid-cols-7 lg:hidden">
        {strip.map((day) => {
          const count = days.get(day)?.count ?? 0;
          const selected = day === date;
          const local = toLocalDate(day);
          return (
            <button
              key={day}
              type="button"
              aria-pressed={selected}
              aria-label={dayCellLabel(day, days.get(day), hasSaved(days.get(day)))}
              onClick={() => onDateChange(day)}
              className={cn(
                'hover:bg-hub-card-hover focus-visible:outline-ring flex min-h-19 cursor-pointer flex-col items-center gap-0.5 rounded-[0.875rem] py-2 focus-visible:outline-2',
                selected && 'bg-primary hover:bg-primary text-white',
              )}
            >
              <span className="text-[0.8125rem] font-medium">
                {day === today ? '오늘' : WEEKDAYS[local.getDay()]}
              </span>
              <span className="text-[1.0625rem] font-extrabold tabular-nums">
                {local.getDate()}
              </span>
              <span
                className={cn(
                  'text-xs font-bold tabular-nums',
                  !selected && 'text-hub-filter-blue',
                )}
              >
                {count > 0 && `${count}건`}
              </span>
            </button>
          );
        })}
      </div>
      <div id={MONTH_ID} className={cn('lg:block', open ? 'mt-2' : 'hidden')}>
        <div className="mb-1 flex items-center justify-between">
          <h2 className="pl-1.5 text-[1.0625rem] font-extrabold tabular-nums">
            {monthLabel(month)}
          </h2>
          <div className="flex">
            <Button
              type="button"
              aria-label="이전 달"
              disabled={month <= range.from}
              onClick={() => onMonthChange(shiftMonth(month, -1))}
              className={navButtonClass}
            >
              <ChevronLeft aria-hidden="true" className="size-4.5" />
            </Button>
            <Button
              type="button"
              aria-label="다음 달"
              disabled={month >= range.to}
              onClick={() => onMonthChange(shiftMonth(month, 1))}
              className={navButtonClass}
            >
              <ChevronRight aria-hidden="true" className="size-4.5" />
            </Button>
          </div>
        </div>
        <CellContext value={{ days, today }}>
          <DayPicker
            mode="single"
            required
            locale={ko}
            weekStartsOn={0}
            showOutsideDays
            hideNavigation
            today={toLocalDate(today)}
            month={toMonthDate(month)}
            startMonth={toMonthDate(range.from)}
            endMonth={toMonthDate(range.to)}
            onMonthChange={(next) => onMonthChange(toDateText(next).slice(0, 7))}
            selected={toLocalDate(date)}
            onSelect={(next) => onDateChange(toDateText(next))}
            components={components}
            classNames={{
              month_caption: 'hidden',
              month_grid: 'w-full table-fixed border-collapse',
              weekday: 'text-hub-muted py-1 text-center text-[0.8125rem] font-semibold',
              day: 'p-0',
            }}
          />
        </CellContext>
        <p className="text-hub-muted mt-2 px-1.5 text-[0.8125rem] leading-relaxed">
          숫자는 그날 시작하거나 마감하는 공고 수예요.
        </p>
      </div>
      <Button
        type="button"
        aria-expanded={open}
        aria-controls={MONTH_ID}
        onClick={() => setOpen(!open)}
        className="text-hub-muted hover:text-hub-ink mt-1 flex min-h-11 w-full cursor-pointer items-center justify-center gap-1 text-sm font-bold lg:hidden"
      >
        {open ? '달력 접기' : '달력 펼치기'}
        <ChevronDown aria-hidden="true" className={cn('size-4', open && 'rotate-180')} />
      </Button>
    </section>
  );
}

function PickerCell({ className, children, ...props }: DayButtonProps) {
  const { day, modifiers } = props;
  const { days, today } = useContext(CellContext);
  const entry = days.get(day.isoDate);
  const saved = hasSaved(entry);
  const quiet = modifiers.outside || day.isoDate < today;

  return (
    <DayButton
      {...props}
      aria-label={dayCellLabel(day.isoDate, entry, saved)}
      aria-current={modifiers.today ? 'date' : undefined}
      className={cn(
        'hover:bg-hub-card-hover focus-visible:outline-ring flex min-h-12 w-full cursor-pointer flex-col items-center justify-center rounded-xl text-sm font-semibold tabular-nums focus-visible:outline-2 focus-visible:-outline-offset-2',
        modifiers.selected && 'bg-hub-filter-blue-surface hover:bg-hub-filter-blue-surface',
        quiet && 'text-hub-subtle',
        className,
      )}
    >
      <span
        className={cn(
          'relative grid size-6.5 place-items-center rounded-full',
          modifiers.today && 'bg-primary text-white',
        )}
      >
        {children}
        {saved && (
          <Star
            aria-hidden="true"
            className="text-hub-accent absolute -top-0.5 -right-2 size-2.5 fill-current"
          />
        )}
      </span>
      <span
        className={cn(
          'h-3.5 text-xs leading-3.5 font-bold',
          quiet ? 'text-hub-subtle' : 'text-hub-filter-blue',
        )}
      >
        {entry && entry.count > 0 && entry.count}
      </span>
    </DayButton>
  );
}
