'use client';

import { CalendarDays, ChevronRight } from 'lucide-react';
import Link from 'next/link';

import { loginPath } from '@/shared/lib/auth/loginPath';
import { trackEvent } from '@/shared/lib/trackEvent';

const calendarFeedPath = '/my-page?tab=calendar';

type Props = { signedIn: boolean };

export default function CalendarConnectLink({ signedIn }: Props) {
  return (
    <Link
      href={signedIn ? calendarFeedPath : loginPath(calendarFeedPath)}
      onClick={() => trackEvent('calendar_connect_click', { signed_in: String(signedIn) })}
      className="text-hub-blue-ink sm:bg-hub-filter-blue-surface sm:hover:bg-hub-filter-blue-hover inline-flex min-h-11 items-center gap-2 text-[0.9375rem] font-bold max-sm:-my-2 max-sm:hover:underline sm:min-h-12 sm:rounded-[0.875rem] sm:px-4.5"
    >
      <CalendarDays aria-hidden="true" className="size-4 max-sm:hidden" />
      내 캘린더에 연결
      <ChevronRight aria-hidden="true" className="-ml-1.5 size-4 sm:hidden" />
    </Link>
  );
}
