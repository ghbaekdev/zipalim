import { cacheLife } from 'next/cache';
import { Suspense } from 'react';

import SaleNoticesLoading from '@/views/sale-notices/ui/SaleNoticesLoading';
import SaleNoticesView from '@/views/sale-notices/ui/SaleNoticesView';

import { filterSales } from '@/features/sale-filters/lib/filterSales';
import { SaleSort } from '@/features/sale-filters/lib/saleSearchParams';

import { getCurrentAccount } from '@/entities/accounts/api/getCurrentAccount';
import { getViewerHouseholdProfile } from '@/entities/household-profiles/api/getViewerHouseholdProfile';
import { getHousingBriefs } from '@/entities/housing-notices/api/getHousingBriefs';
import { getMyhomeCatalog } from '@/entities/housing-notices/api/getMyhomeCatalog';
import { getSaleSnapshot } from '@/entities/sale-notices/api/getSaleSnapshot';
import { listSales } from '@/entities/sale-notices/lib/listSales';

import { LIST_PREVIEW_ROWS } from '@/shared/lib/listPreview';

import { requestTime } from '../../_lib/requestTime';
import { pageMetadata } from '../../_lib/seo';

export const metadata = pageMetadata(
  '/housing/sales',
  '신혼부부 분양 공고',
  '전국 민영·공공분양·신혼희망타운 공고의 신혼부부 특별공급 물량과 청약 일정, 경쟁률을 확인하세요.',
);

export default async function Page() {
  return (
    <Suspense fallback={<SaleNoticesLoading preview={await previewSales()} />}>
      <Sales />
    </Suspense>
  );
}

/** 필터를 고르지 않은 목록의 앞부분. 미리 렌더링한 화면에 들어가며, 못 불러와도 빌드는 이어 간다. */
async function previewSales() {
  'use cache';
  cacheLife('listPreview');
  try {
    const [snapshot, catalog, briefs] = await Promise.all([
      getSaleSnapshot().catch(() => null),
      getMyhomeCatalog().catch(() => null),
      getHousingBriefs().catch(() => []),
    ]);
    const visible = filterSales(
      listSales({
        snapshot,
        catalog: catalog?.notices ?? [],
        briefs,
        household: null,
        now: Date.now(),
      }),
      { query: '', region: '', kind: '', status: '', newlywedOnly: false, sort: SaleSort.LATEST },
    );
    return visible.length
      ? { sales: visible.slice(0, LIST_PREVIEW_ROWS), total: visible.length }
      : null;
  } catch {
    return null;
  }
}

async function Sales() {
  // 공고 목록이 페이지 캐시에 하루 동안 굳지 않게, 요청을 받은 뒤에 읽는다.
  const now = await requestTime();
  // 청약홈과 공급기관 공고 가운데 한쪽만 불러와도 목록을 보여준다.
  const [snapshot, catalog, briefs, household] = await Promise.all([
    getSaleSnapshot().catch(() => null),
    getMyhomeCatalog().catch(() => null),
    getHousingBriefs().catch(() => []),
    currentHousehold(),
  ]);
  if (!snapshot && !catalog) throw new Error('분양 공고 목록이 없어요.');

  return (
    <SaleNoticesView
      sales={listSales({ snapshot, catalog: catalog?.notices ?? [], briefs, household, now })}
      applyhomeMissing={!snapshot}
    />
  );
}

/** 지역 표시에만 쓴다. 조건을 불러오지 못하면 표시하지 않는다. */
async function currentHousehold() {
  const account = await getCurrentAccount();
  return getViewerHouseholdProfile(account?.id).catch(() => null);
}
