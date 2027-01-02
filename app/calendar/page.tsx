import { Suspense } from 'react';

import NoticeCalendarLoading from '@/views/notice-calendars/ui/NoticeCalendarLoading';
import NoticeCalendarView from '@/views/notice-calendars/ui/NoticeCalendarView';

import { noticeMatches } from '@/widgets/housing-notice-details/lib/noticeMatches';

import { mapNoticePath } from '@/features/housing-map/lib/mapNoticePath';
import { toMapNotices } from '@/features/housing-map/lib/toMapNotices';
import { calendarMonthRange } from '@/features/notice-calendar/lib/calendarDays';
import { calendarSearchParams } from '@/features/notice-calendar/lib/calendarSearchParams';
import { noticesForMonth } from '@/features/notice-calendar/lib/noticesForMonth';
import { toCalendarNotices } from '@/features/notice-calendar/lib/toCalendarNotices';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getGeocodedAddresses } from '@/entities/geocoded-addresses/api/getGeocodedAddresses';
import { getViewerHouseholdProfile } from '@/entities/household-profiles/api/getViewerHouseholdProfile';
import { getHousingBriefs } from '@/entities/housing-notices/api/getHousingBriefs';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getHousingLocations } from '@/entities/housing-notices/api/getHousingLocations';
import { getHousingMatchBriefs } from '@/entities/housing-notices/api/getHousingMatchBriefs';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { noticeDigests } from '@/entities/housing-notices/lib/noticeDigests';
import { toCurrentSavedSlugs } from '@/entities/housing-notices/lib/toCurrentSavedSlugs';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { getSavedHousingNotices } from '@/entities/saved-housing-notices/api/getSavedHousingNotices';

import { koreanToday } from '@/shared/lib/koreanToday';

import { requestTime } from '../_lib/requestTime';
import { pageMetadata } from '../_lib/seo';

export const metadata = pageMetadata(
  '/calendar',
  '공고 캘린더',
  '임대·분양 공고의 접수 시작일과 마감일을 달력에서 확인하세요.',
);

export default function Page({ searchParams }: PageProps<'/calendar'>) {
  return (
    <Suspense fallback={<NoticeCalendarLoading />}>
      <NoticeCalendar searchParams={searchParams} />
    </Suspense>
  );
}

async function NoticeCalendar({ searchParams }: Pick<PageProps<'/calendar'>, 'searchParams'>) {
  // 공고 목록이 페이지 캐시에 하루 동안 굳지 않게, 요청을 받은 뒤에 읽는다.
  const now = await requestTime();
  // 상세·위치·분양·주소 사전을 못 불러와도 카탈로그만으로 화면은 연다.
  const [catalog, details, briefs, matchBriefs, locations, snapshot, geocoded, account] =
    await Promise.all([
      getMyhomeCatalog(),
      getHousingDetails().catch(() => []),
      getHousingBriefs().catch(() => []),
      getHousingMatchBriefs().catch(() => []),
      getHousingLocations().catch(() => []),
      getSaleSnapshot().catch(() => null),
      getGeocodedAddresses().catch(() => []),
      getCurrentAccount(),
    ]);
  if (!catalog) throw new Error('주택 공고 목록이 없어요.');
  // 로그인하지 않았으면 이 브라우저에 담아 둔 조건으로 비교한다.
  const [saved, household] = await Promise.all([
    account ? getSavedHousingNotices(account.id).catch(() => undefined) : [],
    getViewerHouseholdProfile(account?.id).catch(() => undefined),
  ]);

  const savedSlugs = toCurrentSavedSlugs(catalog.notices, saved ?? []);
  // 지도에 올라가는 공고만 지도 링크를 갖는다.
  const mapHrefs = new Map(
    toMapNotices({
      catalog: catalog.notices,
      facts: details,
      locations,
      snapshot,
      geocoded,
      household: null,
      savedSlugs: [],
      now,
    }).map(({ key }) => [key, mapNoticePath(key)]),
  );

  const notices = toCalendarNotices({
    catalog: catalog.notices,
    facts: details,
    briefs,
    snapshot,
    household: household ?? null,
    matches: noticeMatches({
      catalog: catalog.notices,
      facts: details,
      briefs: matchBriefs,
      household: household ?? null,
      now,
    }),
    digests: noticeDigests({
      catalog: catalog.notices,
      facts: details,
      briefs: matchBriefs,
      locations,
      now,
    }),
    savedSlugs,
    mapHrefs,
    now,
  });

  const today = koreanToday(now);
  const range = calendarMonthRange(notices, today);
  const params = await searchParams;
  const requested = calendarSearchParams({ get: (key) => [params[key]].flat()[0] ?? null }, today);
  const month =
    requested.month >= range.from && requested.month <= range.to
      ? requested.month
      : today.slice(0, 7);

  return (
    <NoticeCalendarView
      // 끝난 공고가 대부분이라 고른 달에 필요한 것만 보낸다. 지난달로 넘기면 그 달로 다시 그린다.
      notices={noticesForMonth(notices, month, today)}
      loadedMonth={month}
      range={range}
      today={today}
      signedIn={Boolean(account)}
      hasConditions={Boolean(household)}
      conditionsFailed={household === undefined}
      savedFailed={saved === undefined}
      applyhomeMissing={!snapshot}
    />
  );
}
