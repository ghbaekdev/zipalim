import type { Metadata } from 'next';
import { Suspense } from 'react';

import HousingMapLoading from '@/views/housing-maps/ui/HousingMapLoading';
import HousingMapView from '@/views/housing-maps/ui/HousingMapView';

import { noticeMapDetails } from '@/widgets/housing-notice-details/lib/noticeMapDetails';
import { noticeMatches } from '@/widgets/housing-notice-details/lib/noticeMatches';

import { mapNoticePath } from '@/features/housing-map/lib/mapNoticePath';
import { toMapNotices } from '@/features/housing-map/lib/toMapNotices';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getGeocodedAddresses } from '@/entities/geocoded-addresses/api/getGeocodedAddresses';
import { getViewerHouseholdProfile } from '@/entities/household-profiles/api/getViewerHouseholdProfile';
import { getHousingBriefs } from '@/entities/housing-notices/api/getHousingBriefs';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getHousingLocations } from '@/entities/housing-notices/api/getHousingLocations';
import { getHousingMatchBriefs } from '@/entities/housing-notices/api/getHousingMatchBriefs';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { getMyhomeNotice } from '@/entities/housing-notices/api/getMyhomeNotice';
import { noticeDigests } from '@/entities/housing-notices/lib/noticeDigests';
import { toCurrentSavedSlugs } from '@/entities/housing-notices/lib/toCurrentSavedSlugs';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { APPLYHOME_KEY_PREFIX, saleSaveKey } from '@/entities/sale-notices/lib/saleSaveKey';
import { getSavedHousingNotices } from '@/entities/saved-housing-notices/api/getSavedHousingNotices';

import { koreanToday } from '@/shared/lib/koreanToday';

import { requestTime } from '../_lib/requestTime';
import { pageMetadata } from '../_lib/seo';

const MAP_DESCRIPTION =
  '신혼부부가 신청할 수 있는 수도권 임대와 전국 분양 공고를 지도에서 위치와 주택형별로 비교하세요.';

/** 공고를 고른 주소로 공유하면 미리보기에 그 공고 이름을 보여준다. */
export async function generateMetadata({ searchParams }: PageProps<'/map'>): Promise<Metadata> {
  const { notice: key } = await searchParams;
  const title = typeof key === 'string' ? await noticeTitle(key).catch(() => undefined) : undefined;
  if (typeof key !== 'string' || !title) {
    return pageMetadata('/map', '주택 공고 지도', MAP_DESCRIPTION);
  }
  return {
    ...pageMetadata(
      '/map',
      title,
      '주택 위치와 공급 유형, 주택형을 지도에서 확인하세요.',
      mapNoticePath(key),
    ),
    // 같은 지도가 공고마다 따로 색인되지 않게 한다. noindex와 뜻이 엇갈리는 canonical은 뺀다.
    alternates: undefined,
    robots: { index: false },
  };
}

async function noticeTitle(key: string): Promise<string | undefined> {
  if (!key.startsWith(APPLYHOME_KEY_PREFIX)) return (await getMyhomeNotice(key))?.notice.title;
  const snapshot = await getSaleSnapshot();
  return snapshot?.notices.find(({ id }) => saleSaveKey(id) === key)?.title;
}

export default function Page() {
  return (
    <Suspense fallback={<HousingMapLoading />}>
      <HousingMap />
    </Suspense>
  );
}

async function HousingMap() {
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

  const sources = { catalog: catalog.notices, facts: details, briefs: matchBriefs, now };
  const notices = toMapNotices({
    catalog: catalog.notices,
    facts: details,
    briefs,
    locations,
    snapshot,
    geocoded,
    household: household ?? null,
    matches: noticeMatches({ ...sources, household: household ?? null }),
    digests: noticeDigests({ ...sources, locations }),
    details: noticeMapDetails({ ...sources, locations, household: household ?? null }),
    savedSlugs: toCurrentSavedSlugs(catalog.notices, saved ?? []),
    now,
  });

  return (
    <HousingMapView
      notices={notices}
      appKey={process.env.KAKAO_JAVASCRIPT_KEY}
      desiredRegions={household?.desired_regions ?? []}
      today={koreanToday(now)}
      signedIn={Boolean(account)}
      hasConditions={Boolean(household)}
      conditionsFailed={household === undefined}
    />
  );
}
