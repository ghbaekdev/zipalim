import 'server-only';

import { noticeMapDetails } from '@/widgets/housing-notice-details/lib/noticeMapDetails';
import { noticeMatches } from '@/widgets/housing-notice-details/lib/noticeMatches';

import { toMapNotices } from '@/features/housing-map/lib/toMapNotices';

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

/** 지도의 공고 전부. 접수 종료 공고와 주택형까지 있어 화면에는 필요한 만큼만 보낸다. */
export async function readMapNotices(now: number) {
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
  return { notices, account, household };
}
