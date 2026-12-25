import Link from 'next/link';

import { daysAway, shortDay } from '../lib/agendaText';
import { savedSchedule } from '../lib/calendarAgenda';
import type { CalendarNotice } from '../model/types';

type Props = {
  notices: CalendarNotice[];
  today: string;
  /** 로그인했으면 null */
  loginHref: string | null;
  savedFailed: boolean;
};

const LIMIT = 5;

/** 관심 공고의 다음 일정. 로그인하지 않았으면 무엇을 볼 수 있는지 알린다. */
export default function SavedSchedule({ notices, today, loginHref, savedFailed }: Props) {
  const steps = savedSchedule(notices, today).slice(0, LIMIT);
  return (
    <section aria-labelledby="saved-schedule-heading" className="hub-card p-5">
      <h2 id="saved-schedule-heading" className="text-[1.0625rem] font-extrabold">
        관심 공고 일정
      </h2>
      {loginHref ? (
        <p className="text-hub-muted mt-1.5 text-sm leading-relaxed">
          로그인하면 관심 공고의 특별공급·순위별 접수·발표·계약 일정이 따로 보여요.{' '}
          <Link
            href={loginHref}
            prefetch={false}
            className="text-hub-accent font-semibold underline underline-offset-3"
          >
            로그인
          </Link>
        </p>
      ) : savedFailed ? (
        <p role="status" className="text-hub-muted mt-1.5 text-sm">
          관심 공고를 불러오지 못했어요.
        </p>
      ) : steps.length ? (
        <ul className="divide-hub-canvas divide-y">
          {steps.map(({ notice, label, on }) => (
            <li key={notice.key}>
              <Link
                href={notice.href}
                prefetch={false}
                className="group flex min-h-15 items-center justify-between gap-3 py-2.5"
              >
                <span className="min-w-0">
                  <span className="line-clamp-1 text-[0.9375rem] font-bold group-hover:underline">
                    {notice.title}
                  </span>
                  <span className="text-hub-muted text-[0.8125rem] tabular-nums">
                    {label} {shortDay(on)}
                  </span>
                </span>
                <span className="text-hub-blue-ink shrink-0 text-sm font-bold tabular-nums">
                  {daysAway(on, today)}
                </span>
              </Link>
            </li>
          ))}
        </ul>
      ) : (
        <p className="text-hub-muted mt-1.5 text-sm leading-relaxed">
          공고에서 책갈피를 누르면 다음 일정이 여기에 나와요.
        </p>
      )}
    </section>
  );
}
