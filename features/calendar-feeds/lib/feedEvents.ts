import { createHash } from 'node:crypto';

import type { CalendarNotice } from '@/features/notice-calendar/model/types';

import { withUtm } from '../../../shared/lib/withUtm.ts';
import { calendarDays } from '../../notice-calendar/lib/calendarDays.ts';
import type { FeedEvent } from '../model/types.ts';

const UID_DOMAIN = 'zipalim.app';

/** 저장한 공고의 일정을 날짜순으로 펼친다. 사이트 캘린더의 내 관심 공고 줄과 같다 */
export function feedEvents(notices: CalendarNotice[], origin: string): FeedEvent[] {
  const days = calendarDays(notices);
  const seen = new Map<string, number>();
  const events: FeedEvent[] = [];

  for (const on of [...days.keys()].sort()) {
    for (const { notice, label } of days.get(on)!.mine) {
      const base = `${notice.key}\n${label}`;
      const count = (seen.get(base) ?? 0) + 1;
      seen.set(base, count);
      const input = count === 1 ? base : `${base}\n${count}`;
      const url = withUtm(`${origin}${notice.href}`, { source: 'calendar', medium: 'feed' });
      events.push({
        uid: `${createHash('sha1').update(input).digest('hex')}@${UID_DOMAIN}`,
        on,
        summary: `${label} · ${notice.title}`,
        description: notice.location ? `${notice.location}\n${url}` : url,
        url,
      });
    }
  }
  return events;
}
