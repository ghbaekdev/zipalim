import type { Metadata } from 'next';
import { Suspense } from 'react';

import HousingMapLoading from '@/views/housing-maps/ui/HousingMapLoading';
import HousingMapView from '@/views/housing-maps/ui/HousingMapView';

import { mapNoticePath } from '@/features/housing-map/lib/mapNoticePath';
import { mapSearchParams } from '@/features/housing-map/lib/mapSearchParams';
import { toMapListNotice } from '@/features/housing-map/lib/toMapListNotice';
import { MapNoticeStatus } from '@/features/housing-map/model/types';

import { getMyhomeNotice } from '@/entities/housing-notices/api/getMyhomeNotice';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { APPLYHOME_KEY_PREFIX, saleSaveKey } from '@/entities/sale-notices/lib/saleSaveKey';

import { preloadKakaoMap } from '@/shared/lib/kakao/preloadKakaoMap';
import { koreanToday } from '@/shared/lib/koreanToday';

import { readMapNotices } from '../_lib/readMapNotices';
import { requestTime } from '../_lib/requestTime';
import { pageMetadata } from '../_lib/seo';

const MAP_DESCRIPTION =
  '신혼부부가 신청할 수 있는 전국 임대와 분양 공고를 지도에서 위치와 주택형별로 비교하세요.';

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

export default function Page({ searchParams }: PageProps<'/map'>) {
  preloadKakaoMap(process.env.KAKAO_JAVASCRIPT_KEY);
  return (
    <Suspense fallback={<HousingMapLoading />}>
      <HousingMap searchParams={searchParams} />
    </Suspense>
  );
}

async function HousingMap({ searchParams }: Pick<PageProps<'/map'>, 'searchParams'>) {
  // 공고 목록이 페이지 캐시에 하루 동안 굳지 않게, 요청을 받은 뒤에 읽는다.
  const now = await requestTime();
  const [{ notices, account, household }, params] = await Promise.all([
    readMapNotices(now),
    searchParams,
  ]);
  const { filters, selection } = mapSearchParams({
    get: (key) => [params[key]].flat()[0] ?? null,
  });
  // 접수 종료 공고는 기본 화면에서 숨기므로 주소가 가리킬 때만 보낸다. 나머지는 화면이 필요할 때 받는다.
  const closedIncluded = filters.statuses.includes(MapNoticeStatus.CLOSED);
  const first = notices.filter(
    ({ key, status }) =>
      closedIncluded || status !== MapNoticeStatus.CLOSED || key === selection.notice,
  );

  return (
    <HousingMapView
      notices={first.map(toMapListNotice)}
      regions={[...new Set(notices.flatMap((notice) => notice.regions))]}
      closedIncluded={closedIncluded}
      appKey={process.env.KAKAO_JAVASCRIPT_KEY}
      desiredRegions={household?.desired_regions ?? []}
      today={koreanToday(now)}
      signedIn={Boolean(account)}
      hasConditions={Boolean(household)}
      conditionsFailed={household === undefined}
    />
  );
}
