import { cacheLife } from 'next/cache';
import { Suspense } from 'react';

import HousingNoticesLoading from '@/views/housing-notices/ui/HousingNoticesLoading';
import HousingNoticesView from '@/views/housing-notices/ui/HousingNoticesView';

import { filterHousingNotices } from '@/features/housing-filters/lib/filterHousingNotices';
import { HousingSort } from '@/features/housing-filters/lib/housingSearchParams';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getViewerHouseholdProfile } from '@/entities/household-profiles/api/getViewerHouseholdProfile';
import { getHousingDetails } from '@/entities/housing-notices/api/getHousingDetails';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { assessHousingNotice } from '@/entities/housing-notices/lib/assessHousingNotice';
import { listRentalNotices } from '@/entities/housing-notices/lib/listRentalNotices';
import { toCurrentSavedSlugs } from '@/entities/housing-notices/lib/toCurrentSavedSlugs';
import { getSavedHousingNotices } from '@/entities/saved-housing-notices/api/getSavedHousingNotices';

import { koreanToday } from '@/shared/lib/koreanToday';
import { LIST_PREVIEW_ROWS } from '@/shared/lib/listPreview';

import { requestTime } from '../_lib/requestTime';
import { pageMetadata } from '../_lib/seo';

export const metadata = pageMetadata(
  '/housing',
  '청년·신혼부부 공공임대 공고',
  '청년과 신혼부부가 신청할 수 있는 전국 공공임대 공고와 모집 일정을 확인하세요.',
);

export default async function Page() {
  return (
    <Suspense fallback={<HousingNoticesLoading preview={await previewNotices()} />}>
      <HousingNotices />
    </Suspense>
  );
}

/** 필터를 고르지 않은 목록의 앞부분. 미리 렌더링한 화면에 들어가며, 못 불러와도 빌드는 이어 간다. */
async function previewNotices() {
  'use cache';
  cacheLife('listPreview');
  try {
    const [catalog, details] = await Promise.all([
      getMyhomeCatalog(),
      getHousingDetails().catch(() => []),
    ]);
    if (!catalog) return null;
    const { visible } = filterHousingNotices(
      listRentalNotices(catalog.notices, details, Date.now()).map(({ summary }) => summary),
      {
        query: '',
        regions: [],
        type: '',
        tenure: '',
        target: '',
        status: '',
        sort: HousingSort.LATEST,
        hideIneligible: false,
      },
    );
    return visible.length
      ? { notices: visible.slice(0, LIST_PREVIEW_ROWS), total: visible.length }
      : null;
  } catch {
    return null;
  }
}

async function HousingNotices() {
  // 공고 목록이 페이지 캐시에 하루 동안 굳지 않게, 요청을 받은 뒤에 읽는다.
  const now = await requestTime();
  const [catalog, details, account] = await Promise.all([
    getMyhomeCatalog(),
    // 상세를 못 불러와도 카탈로그 정보로 목록은 보여준다.
    getHousingDetails().catch(() => []),
    getCurrentAccount(),
  ]);
  if (!catalog) throw new Error('주택 공고 목록이 없어요.');
  // 로그인하지 않았으면 이 브라우저에 담아 둔 조건으로 비교한다.
  const [saved, household] = await Promise.all([
    account ? getSavedHousingNotices(account.id).catch(() => undefined) : [],
    getViewerHouseholdProfile(account?.id).catch(() => undefined),
  ]);

  const notices = listRentalNotices(catalog.notices, details, now).map(
    ({ notice, facts, summary }) => ({
      ...summary,
      assessment: household
        ? assessHousingNotice(
            facts,
            household,
            notice.announceDate ?? koreanToday(now),
            notice.regions,
          )
        : undefined,
    }),
  );

  return (
    <HousingNoticesView
      notices={notices}
      signedIn={Boolean(account)}
      hasConditions={Boolean(household)}
      conditionsFailed={household === undefined}
      savedSlugs={saved && toCurrentSavedSlugs(catalog.notices, saved)}
    />
  );
}
