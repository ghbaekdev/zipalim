import type { HousingDetailRow } from '@/entities/housing-notices/api/getHousingDetails';
import type { MyhomeCatalog } from '@/entities/housing-notices/model/myhomeCatalog';
import type { SaleSnapshot } from '@/entities/sale-notices/model/types';

import { isFeedToken } from '../../../entities/calendar-feeds/lib/feedToken.ts';
import { toCalendarNotices } from '../../notice-calendar/lib/toCalendarNotices.ts';
import { currentNoticeKeys } from '../../push-alerts/lib/toAlertNotices.ts';
import { feedEvents } from '../lib/feedEvents.ts';
import { toICalendar } from '../lib/toICalendar.ts';

const CALENDAR_NAME = '내집알림 관심 공고';

export type FeedPorts = {
  saved: (token: string) => Promise<{ notice_slug: string }[] | null>;
  catalog: () => Promise<MyhomeCatalog | null>;
  facts: () => Promise<HousingDetailRow[]>;
  snapshot: () => Promise<SaleSnapshot | null>;
};

export type FeedResult =
  { status: 'ok'; body: string } | { status: 'not_found' } | { status: 'unavailable' };

/**
 * 토큰의 저장 공고로 구독 캘린더를 만든다.
 * 캘린더 앱은 실패 응답이면 기존 일정을 두지만 빈 200이면 지우므로,
 * 하나라도 읽지 못하면 빈 캘린더가 아니라 unavailable로 답한다.
 */
export async function calendarFeed(
  token: string,
  input: { now: number; origin: string },
  ports: FeedPorts,
): Promise<FeedResult> {
  if (!isFeedToken(token)) return { status: 'not_found' };
  try {
    const saved = await ports.saved(token);
    if (saved === null) return { status: 'not_found' };
    const [catalog, facts, snapshot] = await Promise.all([
      ports.catalog(),
      ports.facts(),
      ports.snapshot(),
    ]);
    // 로컬 파일로 대신 읽은 카탈로그의 날짜로는 내보내지 않는다.
    // 공고가 하나도 없는 카탈로그는 잘못된 발행이다. 빈 200은 구독자의 캘린더를 지운다.
    if (!catalog || catalog.verificationUnavailable || catalog.notices.length === 0 || !snapshot) {
      return { status: 'unavailable' };
    }
    const currentKey = currentNoticeKeys(catalog.notices, snapshot);
    const notices = toCalendarNotices({
      catalog: catalog.notices,
      facts,
      snapshot,
      household: null,
      savedSlugs: saved.map(({ notice_slug }) => currentKey(notice_slug)),
      mapHrefs: new Map(),
      now: input.now,
      everyClosed: true,
    });
    const events = feedEvents(notices, input.origin);
    return { status: 'ok', body: toICalendar({ name: CALENDAR_NAME, events, now: input.now }) };
  } catch (error) {
    // 토큰은 로그에 남기지 않는다.
    const reason = error instanceof Error ? error.message : String(error);
    console.error('calendar feed unavailable:', reason.replaceAll(token, '[token]'));
    return { status: 'unavailable' };
  }
}
