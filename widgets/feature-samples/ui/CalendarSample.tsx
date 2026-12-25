import { Star } from 'lucide-react';

import { cn } from '@/shared/lib/cn';

import SampleFigure from './SampleFigure';

const days = [
  { weekday: '오늘', date: 15, count: 0 },
  { weekday: '수', date: 16, count: 2 },
  { weekday: '목', date: 17, count: 1 },
  { weekday: '금', date: 18, count: 0 },
  { weekday: '토', date: 19, count: 0 },
  { weekday: '일', date: 20, count: 0 },
  { weekday: '월', date: 21, count: 4 },
];
type Row = { title: string; price: string; badge?: string; saved?: boolean };

const groups: { title: string; rows: Row[] }[] = [
  {
    title: '접수 중 · 마감 빠른 순',
    rows: [
      { title: '신혼 매입임대', price: '보증금 5,000만원부터', badge: 'D-2', saved: true },
      { title: '행복주택', price: '보증금 3,200만원부터', badge: 'D-6' },
    ],
  },
  {
    title: '12월 21일 · 접수 시작',
    rows: [{ title: '공공분양', price: '분양가 4억 1,000만원부터' }],
  },
];

/** 실제 캘린더처럼 날짜 띠 아래에 접수 중인 공고와 앞으로의 일정을 둔다. */
export default function CalendarSample() {
  return (
    <SampleFigure caption="공고 캘린더의 예시 그림이에요. 실제 일정이 아니에요.">
      <div
        role="img"
        aria-label="날짜마다 공고 수가 적힌 7일 띠와, 접수 중인 공고부터 날짜순으로 이어지는 목록. 관심 공고에는 별이 붙어 있다"
        className="grid gap-4 rounded-xl bg-white p-3 tabular-nums"
      >
        <div className="grid grid-cols-7 text-center">
          {days.map(({ weekday, date, count }, index) => (
            <span
              key={date}
              className={cn(
                'grid justify-items-center rounded-xl py-1.5 text-xs font-medium',
                index === 0 && 'bg-primary text-white',
              )}
            >
              {weekday}
              <b className="text-base">{date}</b>
              <span className="text-hub-filter-blue h-4 font-bold">
                {count > 0 && `${count}건`}
              </span>
            </span>
          ))}
        </div>
        {groups.map(({ title, rows }) => (
          <div key={title} className="px-1">
            <p className="text-hub-filter-blue text-[0.8125rem] font-bold">{title}</p>
            {rows.map((row) => (
              <div
                key={row.title}
                className="border-hub-canvas flex items-center justify-between gap-3 border-b py-2.5 last:border-b-0"
              >
                <span className="min-w-0">
                  <span className="flex items-center gap-1 text-[0.9375rem] font-bold">
                    {row.saved && (
                      <Star className="text-hub-filter-blue size-3.5 shrink-0 fill-current" />
                    )}
                    {row.title}
                  </span>
                  <span className="text-hub-muted text-[0.8125rem]">{row.price}</span>
                </span>
                {row.badge && (
                  <span
                    className={cn(
                      'shrink-0 rounded-lg px-2 py-0.5 text-[0.8125rem] font-bold',
                      row.saved
                        ? 'bg-hub-urgent-surface text-hub-urgent-ink'
                        : 'bg-hub-filter-blue-surface text-hub-blue-ink',
                    )}
                  >
                    {row.badge}
                  </span>
                )}
              </div>
            ))}
          </div>
        ))}
      </div>
    </SampleFigure>
  );
}
